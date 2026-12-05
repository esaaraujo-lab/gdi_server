// ★ v1.9.20 (bug do Elton 2026-12-05): a transcrição é DA AULA.
// Numa pasta com 1 transcrição por aula (ex.: Atualidades — 27 vídeos
// e 27 "- transcricao.md" na mesma pasta), o painel mostrava TODAS
// as transcrições como abas da aula aberta e a geração lia as
// primeiras da lista — quase sempre de OUTRAS aulas (a frente web
// v2.15.110 tem a mesma regra).
//
// Regra: um ficheiro de transcrição só entra se o nome (sem extensão
// e sem o marcador de transcrição) for IGUAL ao nome do vídeo da
// aula, comparados normalizados (sem acentos/caixa/pontuação; os
// dígitos contam — "Terrorismo I" ≠ "Terrorismo II"). Se NENHUMA
// transcrição da lista casar com a aula (transcrição genérica ou
// partilhada da pasta), a lista fica como estava.

export function stemOf(name: string): string {
  let t = String(name || "");
  try { t = decodeURIComponent(t); } catch { /* nome cru */ }
  return t
    .replace(/\.[^.]+$/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function isTranscName(name: string): boolean {
  const n = String(name || "");
  const e = (n.split(".").pop() || "").toLowerCase();
  const plain = n
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return plain.includes("transcri") || e === "txt";
}

export function ownTranscOnly<T extends { name: string }>(list: T[], lessonName: string): T[] {
  if (!Array.isArray(list) || !list.length || !lessonName) return list;
  const ls = stemOf(lessonName);
  if (!ls) return list;
  const own = list.filter(
    (f) => isTranscName(f.name) && stemOf(f.name).replace("transcricao", "").replace("transcript", "") === ls
  );
  if (!own.length) return list;
  return list.filter((f) => !isTranscName(f.name) || own.includes(f));
}
