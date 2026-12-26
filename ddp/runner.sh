#!/usr/bin/env bash
# Executado pelo workflow ddp-runner no GitHub Actions (branch ddp-probe).
# Prepara o ambiente (playwright + chromium + xvfb), roda ddp/main.py e
# commita os resultados de volta na branch. No fim, se ainda restam livros,
# tenta relançar o workflow via API (workflow_dispatch) para a proxima ronda.
set -u
cd "$(dirname "$0")/.."

echo "== ddp-runner iniciando: $(date -u '+%Y-%m-%d %H:%M:%S UTC')"

pip install -q playwright pymupdf 2>&1 | tail -n 1 || true
python3 -m playwright install chromium >/dev/null 2>&1 || echo "AVISO: playwright install chromium falhou"
python3 -m playwright install-deps chromium >/dev/null 2>&1 || true
if ! command -v xvfb-run >/dev/null 2>&1; then
  sudo apt-get install -y -q xvfb >/dev/null 2>&1 || echo "AVISO: xvfb indisponivel (browser usara headless)"
fi

python3 ddp/main.py
RC=$?
echo "main.py rc=$RC"

git config user.name  "meggy-bot"
git config user.email "meggy-bot@users.noreply.github.com"
git add -A ddp 2>/dev/null || true
if git diff --cached --quiet; then
  echo "nada para commitar"
else
  git commit -m "ddp: resultados da etapa [skip ci]" || true
  git fetch origin ddp-probe >/dev/null 2>&1 || true
  git rebase origin/ddp-probe >/dev/null 2>&1 || git rebase --abort >/dev/null 2>&1 || true
  git push origin HEAD:ddp-probe || echo "push falhou"
fi

# Auto-relancamento: se ainda restam livros (ddp/resultados/estado.json),
# dispara a proxima ronda via API. Pushes com GITHUB_TOKEN nao disparam
# workflows (anti-recursao), por isso o dispatch explicito — a excecao
# documentada que FUNCIONA com GITHUB_TOKEN. O arquivo do workflow precisa
# existir na branch default (main); tenta main e depois ddp-probe.
if [ -f ddp/resultados/estado.json ] && command -v python3 >/dev/null 2>&1; then
  RESTAM=$(python3 -c "import json;print(json.load(open('ddp/resultados/estado.json')).get('restam',0))" 2>/dev/null || echo 0)
  echo "restam: $RESTAM"
  if [ "${RESTAM:-0}" -gt 0 ] && [ -n "${GITHUB_TOKEN:-}" ] && [ -n "${GITHUB_REPOSITORY:-}" ]; then
    DESPACHADO=""
    for REF in main ddp-probe; do
      HTTP=$(curl -sS -o /tmp/dispatch.out -w "%{http_code}" -X POST \
        -H "Authorization: Bearer $GITHUB_TOKEN" \
        -H "Accept: application/vnd.github+json" \
        "https://api.github.com/repos/$GITHUB_REPOSITORY/actions/workflows/ddp-bootstrap.yml/dispatches" \
        -d "{\"ref\":\"$REF\"}" || echo 000)
      echo "dispatch ($REF): HTTP $HTTP"
      if [ "$HTTP" = "204" ]; then DESPACHADO="$REF"; break; fi
    done
    if [ -z "$DESPACHADO" ]; then
      echo "AVISO: auto-relancamento falhou — rode manualmente: Actions > ddp-bootstrap > Run workflow"
      echo "  https://github.com/$GITHUB_REPOSITORY/actions/workflows/ddp-bootstrap.yml"
      cat /tmp/dispatch.out 2>/dev/null | head -c 400 || true
    fi
  fi
fi
