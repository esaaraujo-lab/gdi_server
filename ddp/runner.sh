#!/usr/bin/env bash
# Executado pelo workflow ddp-runner no GitHub Actions (branch ddp-probe).
# Toda a lógica vive em ddp/main.py — este arquivo só prepara o ambiente
# e faz o commit dos resultados de volta na branch.
set -u
cd "$(dirname "$0")/.."

echo "== ddp-runner iniciando: $(date -u '+%Y-%m-%d %H:%M:%S UTC')"

pip install -q playwright pymupdf 2>&1 | tail -n 1 || true
python3 -m playwright install chromium >/dev/null 2>&1 || echo "AVISO: playwright install chromium falhou"
python3 -m playwright install-deps chromium >/dev/null 2>&1 || true

python3 ddp/main.py
RC=$?
echo "main.py rc=$RC"

# Commita os resultados de volta na branch ddp-probe
git config user.name  "meggy-bot"
git config user.email "meggy-bot@users.noreply.github.com"
git add -A ddp/resultados 2>/dev/null || true
if git diff --cached --quiet; then
  echo "nada para commitar"
else
  git commit -m "ddp: resultados da etapa [skip ci]" || true
  git push origin HEAD:ddp-probe || echo "push falhou"
fi
