// ═══════════════════════════════════════════════════════════════
// ★ v1.9.14 — MindMapPanel: a aba Mapa Mental do app Windows.
// Os MESMOS dados do site: lê/grava pelas rotas do worker
// (/api/ai/mindmap e /api/ai/mindmap/explain, via o comando Rust
// mindmap_request com a sessão) — o mapa gerado aqui aparece no
// site e vice-versa. Renderizador SVG próprio, portado do site:
// centro, ramos alternados E/D, curvas, zoom/pan, recolher por
// ramo, explicação ao clicar no nó, lote por ramo/centro.
// ═══════════════════════════════════════════════════════════════
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { listFolder, fetchText, extractPdfText, mindmapGet, mindmapPost } from "../lib/api";
import { ownTranscOnly } from "../lib/transc";

type MMNode = { texto: string; filhos?: MMNode[] };
type MMTree = { centro: string; ramos: MMNode[] };
type LNode = {
  cx: number; cy: number; w: number; h: number; lines: string[];
  color: number; key: string; hasKids: boolean; collapsed: boolean; side: number;
};

const HUES = [262, 200, 155, 20, 330, 95, 45, 285];
const BASE_URL = "https://educa.eu.org";

function wrap(s: string, per: number): string[] {
  const words = String(s || "").split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur && (cur + " " + w).length > per) { lines.push(cur); cur = w; }
    else cur = cur ? cur + " " + w : w;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

// Título do mapa = só o nome da aula (a mesma regra do site .107).
function cleanCentro(s: string): string {
  const t = String(s || "").trim().replace(/\.(mp4|mkv|avi|mov|webm|mp3|m4a|wav)$/i, "");
  const genericas: Record<string, number> = { aula: 1, video: 1, "vídeo": 1, parte: 1, ep: 1, episodio: 1, "episódio": 1 };
  const parts = t.split(/\s+-\s+/);
  while (parts.length > 1) {
    const last = parts[parts.length - 1].trim();
    if (/^\d+$/.test(last) || genericas[last.toLowerCase()]) parts.pop(); else break;
  }
  return parts.join(" - ").trim() || t;
}

function layout(tree: MMTree, collapsed: Set<string>) {
  const nodes: LNode[] = [];
  const links: { p: LNode; c: LNode; color: number }[] = [];
  const kidsOf = (n: MMNode, key: string): MMNode[] => (n.filhos && !collapsed.has(key)) ? n.filhos : [];
  function blockH(n: MMNode, key: string): number {
    const kids = kidsOf(n, key);
    if (!kids.length) return 42;
    return Math.max(42, kids.reduce((a, k, i) => a + blockH(k, key + "." + i), 0) + (kids.length - 1) * 12);
  }
  function place(n: MMNode, side: number, level: number, yTop: number, color: number, key: string, parent: LNode | null): LNode {
    const lines = wrap(n.texto, 19);
    const capW = level === 1 ? 185 : level === 2 ? 170 : 150;
    const w = Math.max(80, Math.min(capW, Math.max(...lines.map(l => l.length)) * 7.2 + 24));
    const h = Math.max(36, lines.length * 15 + 13);
    const cx = 720 + side * (level * 185 + 55);
    const node: LNode = { cx, cy: yTop + blockH(n, key) / 2, w, h, lines, color, key, hasKids: !!(n.filhos && n.filhos.length), collapsed: collapsed.has(key), side };
    nodes.push(node);
    if (parent) links.push({ p: parent, c: node, color });
    let cy = yTop;
    kidsOf(n, key).forEach((k, i) => { const kh = blockH(k, key + "." + i); place(k, side, level + 1, cy, color, key + "." + i, node); cy += kh + 12; });
    return node;
  }
  const sides: Record<string, { r: MMNode; i: number }[]> = { "-1": [], "1": [] };
  (tree.ramos || []).forEach((r, i) => sides[i % 2 === 0 ? "-1" : "1"].push({ r, i }));
  const totals: Record<string, number> = {};
  for (const sd of ["-1", "1"]) totals[sd] = sides[sd].reduce((a, e) => a + blockH(e.r, "r" + e.i), 0) + Math.max(0, sides[sd].length - 1) * 26;
  const H = Math.max(totals["-1"], totals["1"], 160);
  const centroLines = wrap(cleanCentro(tree.centro), 22);
  const centro: LNode = {
    key: "c", cx: 720, cy: H / 2 + 40,
    w: Math.max(120, Math.min(240, Math.max(...centroLines.map(l => l.length)) * 7.6 + 30)),
    h: Math.max(44, centroLines.length * 16 + 16),
    lines: centroLines, color: -1, hasKids: false, collapsed: false, side: 0,
  };
  for (const sd of ["-1", "1"]) {
    let y = 40 + (H - totals[sd]) / 2;
    for (const e of sides[sd]) { const bh = blockH(e.r, "r" + e.i); place(e.r, Number(sd), 1, y, HUES[e.i % HUES.length], "r" + e.i, centro); y += bh + 26; }
  }
  return { nodes, links, centro, W: 1440, H: H + 80 };
}

function nodePathText(tree: MMTree, key: string): { texts: string[]; nodeText: string } | null {
  if (!tree || !key || key[0] !== "r") return null;
  const parts = key.slice(1).split(".").map(Number);
  let node: MMNode | undefined = (tree.ramos || [])[parts[0]];
  if (!node) return null;
  const texts = [tree.centro, node.texto];
  for (let i = 1; i < parts.length; i++) {
    node = (node.filhos || [])[parts[i]];
    if (!node) return null;
    texts.push(node.texto);
  }
  return { texts, nodeText: node.texto };
}

function subtreeKeys(tree: MMTree, rootKey: string | null): string[] {
  const out: string[] = [];
  const walk = (node: MMNode, key: string) => { out.push(key); (node.filhos || []).forEach((f, j) => walk(f, key + "." + j)); };
  if (!rootKey) { (tree.ramos || []).forEach((r, i) => walk(r, "r" + i)); return out; }
  const parts = rootKey.slice(1).split(".").map(Number);
  let node: MMNode | undefined = (tree.ramos || [])[parts[0]];
  for (let i = 1; i < parts.length; i++) { node = node && (node.filhos || [])[parts[i]]; }
  if (node) walk(node, rootKey);
  return out;
}

type Props = {
  lessonName: string;
  coursePath: string;
  driveIndex: number;
  folderPath: string;
};

export default function MindMapPanel({ lessonName, coursePath, driveIndex, folderPath }: Props) {
  // ★ v1.9.15 — correcção do contrato com o worker (a v1.9.14 nasceu a ler
  // respostas que não existem): o GET devolve {maps:[…]} e o generate
  // devolve {tree} no topo — a app lia d.map.tree, por isso nunca via o
  // mapa já gerado e mostrava "Não foi possível gerar o mapa agora." mesmo
  // quando o servidor tinha gerado e guardado. E o coursePath da API é o
  // caminho da PASTA da aula (semântica do site), não o do ficheiro.
  const apiCoursePath = folderPath || coursePath;
  const [tree, setTree] = useState<MMTree | null>(null);
  const [author, setAuthor] = useState<string>("");
  const [msg, setMsg] = useState<string>("A carregar o mapa mental…");
  const [error, setError] = useState<string>("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const [panel, setPanel] = useState<{ key: string; title: string; body: string; author?: string } | null>(null);
  const [batch, setBatch] = useState<string>("");
  const srcCache = useRef<string | null>(null);
  const batchOn = useRef(false);
  const expSeq = useRef(0);
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);

  const L = useMemo(() => (tree ? layout(tree, collapsed) : null), [tree, collapsed]);

  // ─── montagem da fonte (a mesma ordem do site .103) ───
  async function collectSource(): Promise<string> {
    if (srcCache.current !== null) return srcCache.current;
    let out = "";
    let pdfSeen = 0;
    const ext = (name: string) => (name.split(".").pop() || "").toLowerCase();
    const rk = (name: string) => {
      const e = ext(name); const tr = /transcri/i.test(name);
      if (tr && e === "md") return 0; if (tr) return 1; if (e === "md" || e === "html") return 2; return 3;
    };
    const abs = (l: string) => (l.startsWith("http") ? l : BASE_URL + l);
    try {
      const files = ownTranscOnly((await listFolder(driveIndex, folderPath)) || [], lessonName); // ★ v1.9.20: só a transcrição DESTA aula
      const textsHere = files.filter(f => ["md", "txt", "html"].includes(ext(f.name))).sort((a, b) => rk(a.name) - rk(b.name));
      for (const f of textsHere.slice(0, 3)) {
        if (out.length >= 6000) break;
        if (f.link) { try { const t = await fetchText(abs(f.link)); if (t) out += "\n\n--- " + f.name + " ---\n" + t.substring(0, 20000); } catch (_) { /* skip */ } }
      }
      let subPdfs: typeof files = [];
      if (out.trim().length < 200) {
        const subs = files.filter(f => f.mime_type === "application/vnd.google-apps.folder").slice(0, 5);
        for (const sf of subs) {
          let subFiles: typeof files = [];
          try { subFiles = (await listFolder(driveIndex, folderPath + encodeURIComponent(sf.name) + "/")) || []; } catch (_) { /* skip */ }
          const stx = subFiles.filter(f => ["md", "txt", "html"].includes(ext(f.name))).sort((a, b) => rk(a.name) - rk(b.name));
          for (const f of stx.slice(0, 3)) {
            if (f.link) { try { const t = await fetchText(abs(f.link)); if (t) out += "\n\n--- " + f.name + " ---\n" + t.substring(0, 20000); } catch (_) { /* skip */ } }
          }
          subPdfs = subPdfs.concat(subFiles.filter(f => ext(f.name) === "pdf"));
          if (out.trim().length >= 200) break;
        }
      }
      if (out.trim().length < 200) {
        const pdfs = files.filter(f => ext(f.name) === "pdf").concat(subPdfs);
        for (const f of pdfs.slice(0, 3)) {
          pdfSeen++;
          if (f.link) { try { const t = await extractPdfText(abs(f.link)); if (t) out += "\n\n--- " + f.name + " ---\n" + t.substring(0, 30000); } catch (_) { /* skip */ } }
          if (out.trim().length >= 200) break;
        }
      }
      if (out.trim().length < 200) {
        try {
          const d = await mindmapGet("/api/ai/shared-summaries?lesson=" + encodeURIComponent(lessonName));
          const s = d && d.summaries && d.summaries[0] && d.summaries[0].summary;
          if (s && String(s).trim().length >= 200) out = String(s).substring(0, 30000);
        } catch (_) { /* skip */ }
      }
    } catch (_) { /* sem fonte */ }
    if (out.trim().length < 200) {
      (collectSource as any)._pdfSeen = pdfSeen;
      srcCache.current = "";
      return "";
    }
    srcCache.current = out;
    return out;
  }

  // ★ v1.9.15: procura o mapa já guardado no servidor (o mesmo que o site
  // vê). Primeiro com o coursePath da pasta; se a grafia do caminho diferir,
  // tenta só pelo nome e aceita apenas o mapa desta pasta (ou sem pasta).
  async function findExisting(): Promise<{ tree: MMTree; author: string } | null> {
    try {
      const d = await mindmapGet("/api/ai/mindmap?lessonName=" + encodeURIComponent(lessonName) + "&coursePath=" + encodeURIComponent(apiCoursePath));
      const maps = d && d.ok && Array.isArray(d.maps) ? d.maps : [];
      if (maps.length && maps[0].tree) return { tree: maps[0].tree as MMTree, author: maps[0].author || "" };
    } catch (_) { /* tenta sem coursePath */ }
    try {
      const d = await mindmapGet("/api/ai/mindmap?lessonName=" + encodeURIComponent(lessonName));
      const maps = d && d.ok && Array.isArray(d.maps) ? d.maps : [];
      const norm = (s: string) => { try { return decodeURIComponent(s); } catch (_) { return s; } };
      const mine = maps.find((x: any) => x && x.tree && (!x.coursePath || norm(String(x.coursePath)).replace(/\/+$/, "") === norm(apiCoursePath).replace(/\/+$/, "")));
      if (mine) return { tree: mine.tree as MMTree, author: mine.author || "" };
    } catch (_) { /* sem mapa */ }
    return null;
  }

  async function generate(force: boolean) {
    setError("");
    setMsg("🐩 A Meggy está a gerar o mapa mental… (pode demorar até 1 minuto)");
    setTree(null);
    if (!force) {
      const ex = await findExisting();
      if (ex) { setTree(ex.tree); setAuthor(ex.author); setMsg(""); return; }
    }
    const sourceText = await collectSource();
    if (sourceText.trim().length < 200) {
      const pdfSeen = (collectSource as any)._pdfSeen || 0;
      setMsg("");
      setError(pdfSeen > 0
        ? "Encontrei PDF(s) nesta aula, mas não consegui extrair texto deles — provavelmente são PDFs de imagem (escaneados), sem texto legível. O mapa nasce do texto da aula: a transcrição, um material em MD/TXT, um PDF com texto, ou o Resumo Meggy já gerado."
        : "Não encontrei material legível nesta aula (nem textos, nem PDF com texto, nem um resumo já gerado). Gera primeiro o Resumo Meggy desta aula e tenta outra vez — o mapa pode nascer do resumo.");
      return;
    }
    try {
      const d = await mindmapPost("/api/ai/mindmap/generate", { lessonName, coursePath: apiCoursePath, sourceText, force });
      if (d && d.ok && d.tree) {
        setTree(d.tree as MMTree);
        setAuthor(d.author || "");
        setMsg("");
      } else {
        setMsg("");
        setError((d && d.error) || "Não foi possível gerar o mapa agora.");
      }
    } catch (e) {
      setMsg("");
      setError("Falha de rede ao gerar o mapa. " + String(e));
    }
  }

  useEffect(() => {
    let alive = true;
    (async () => {
      const ex = await findExisting().catch(() => null);
      if (!alive) return;
      if (ex) { setTree(ex.tree); setAuthor(ex.author); setMsg(""); return; }
      if (alive) generate(false);
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonName, folderPath]);

  // ─── explicações ───
  async function explainNode(key: string) {
    if (!tree) return;
    const info = nodePathText(tree, key);
    if (!info) return;
    const seq = ++expSeq.current;
    const nodeKey = info.texts.join(" > ").slice(0, 320);
    setPanel({ key, title: info.nodeText, body: "A Meggy está a explicar…" });
    try {
      const d = await mindmapGet("/api/ai/mindmap/explain?lessonName=" + encodeURIComponent(lessonName) + "&coursePath=" + encodeURIComponent(apiCoursePath) + "&nodeKey=" + encodeURIComponent(nodeKey));
      if (d && d.ok && d.note) {
        if (seq === expSeq.current) setPanel({ key, title: info.nodeText, body: d.note.explanation || "", author: d.note.author || "Aluno" });
        return;
      }
    } catch (_) { /* gera a seguir */ }
    if (seq !== expSeq.current) return;
    setPanel({ key, title: info.nodeText, body: "A gerar a explicação… (a primeira vez demora uns segundos)" });
    const sourceText = await collectSource();
    try {
      const d2 = await mindmapPost("/api/ai/mindmap/explain", { lessonName, coursePath: apiCoursePath, nodeKey, nodeText: info.nodeText, pathText: nodeKey, sourceText });
      if (seq !== expSeq.current) return;
      if (d2 && d2.ok && d2.note) setPanel({ key, title: info.nodeText, body: d2.note.explanation || "", author: d2.note.author || "Aluno" });
      else setPanel({ key, title: info.nodeText, body: "⚠️ " + ((d2 && d2.error) || "Não foi possível gerar a explicação agora.") });
    } catch (_) {
      if (seq === expSeq.current) setPanel({ key, title: info.nodeText, body: "⚠️ Falha de rede ao gerar a explicação." });
    }
  }

  async function ensureNote(key: string, sourceText: string): Promise<"have" | "made" | "fail"> {
    if (!tree) return "fail";
    const info = nodePathText(tree, key);
    if (!info) return "fail";
    const nodeKey = info.texts.join(" > ").slice(0, 320);
    try {
      const d = await mindmapGet("/api/ai/mindmap/explain?lessonName=" + encodeURIComponent(lessonName) + "&coursePath=" + encodeURIComponent(apiCoursePath) + "&nodeKey=" + encodeURIComponent(nodeKey));
      if (d && d.ok && d.note) return "have";
    } catch (_) { /* gera */ }
    try {
      const d2 = await mindmapPost("/api/ai/mindmap/explain", { lessonName, coursePath: apiCoursePath, nodeKey, nodeText: info.nodeText, pathText: nodeKey, sourceText });
      if (d2 && d2.ok && d2.note) return "made";
    } catch (_) { /* falhou */ }
    return "fail";
  }

  async function generateBatch(rootKey: string | null, label: string) {
    if (!tree) return;
    if (batchOn.current) { setBatch("Já estou a gerar explicações — espera que termine…"); return; }
    const keys = subtreeKeys(tree, rootKey);
    if (!keys.length) return;
    batchOn.current = true;
    let made = 0, have = 0, fail = 0;
    setBatch("A preparar o material da aula…");
    const sourceText = await collectSource();
    for (let i = 0; i < keys.length; i++) {
      setBatch("A gerar as explicações de " + label + ": " + (i + 1) + "/" + keys.length + "…");
      const res = await ensureNote(keys[i], sourceText);
      if (res === "made") made++; else if (res === "have") have++; else fail++;
      if (panel && panel.key === keys[i] && res === "made") explainNode(keys[i]);
    }
    batchOn.current = false;
    setBatch("✓ Explicações de " + label + " prontas: " + made + " nova(s)" + (have ? ", " + have + " já existia(m)" : "") + (fail ? " · " + fail + " falharam — clica outra vez para repetir as que faltam." : "."));
  }

  function onNodeClick(key: string) {
    if (key === "c") { generateBatch(null, "todo o mapa"); return; }
    explainNode(key);
    if (/^r\d+$/.test(key) && tree) {
      const info = nodePathText(tree, key);
      generateBatch(key, "o ramo \"" + (info ? info.nodeText : "") + "\"");
    }
  }

  const btn: CSSProperties = {
    background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.12)",
    color: "var(--text)", borderRadius: "8px", padding: "5px 10px", cursor: "pointer", fontSize: "12px",
  };

  if (!tree) {
    return (
      <div style={{ padding: "18px", overflowY: "auto", height: "100%" }}>
        {error ? (
          <>
            <div style={{ color: "#f0a35e", fontSize: "13px", lineHeight: 1.55, marginBottom: "12px" }}>{error}</div>
            <button onClick={() => generate(false)} style={{ ...btn, background: "#7c4dff", border: "none", color: "#fff", fontWeight: 600, padding: "8px 14px" }}>Tentar outra vez</button>
          </>
        ) : (
          <div style={{ color: "#a78bfa", fontSize: "13px" }}>{msg}</div>
        )}
      </div>
    );
  }

  const nodeSvg = (n: LNode, isCentro: boolean) => {
    const fill = isCentro ? "#7c4dff" : `hsla(${n.color},70%,55%,0.16)`;
    const stroke = isCentro ? "#7c4dff" : `hsl(${n.color},70%,62%)`;
    const tcol = isCentro ? "#fff" : "#e6edf3";
    return (
      <g key={n.key || "c"} onClick={() => onNodeClick(isCentro ? "c" : n.key)} style={{ cursor: "pointer" }}>
        <rect x={n.cx - n.w / 2} y={n.cy - n.h / 2} width={n.w} height={n.h} rx={11} fill={fill} stroke={stroke} strokeWidth={isCentro ? 2 : 1.4} />
        {n.lines.map((ln, li) => (
          <text key={li} x={n.cx} y={n.cy + (li - (n.lines.length - 1) / 2) * 15 + 4.5} textAnchor="middle" fontSize={isCentro ? 13.5 : 12.5} fontWeight={isCentro ? 700 : 500} fill={tcol}>{ln}</text>
        ))}
        {!isCentro && n.hasKids && (
          <text
            x={n.cx + n.side * (n.w / 2 - 10)} y={n.cy - n.h / 2 + 16} textAnchor="middle" fontSize={14}
            fill={`hsl(${n.color},70%,70%)`} style={{ cursor: "pointer" }}
            onClick={(e) => {
              e.stopPropagation();
              setCollapsed(prev => { const nx = new Set(prev); if (nx.has(n.key)) nx.delete(n.key); else nx.add(n.key); return nx; });
            }}
          >{n.collapsed ? "▸" : "▾"}</text>
        )}
      </g>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 12px", flexWrap: "wrap" }}>
        <span style={{ fontSize: "13px", fontWeight: 600 }}>🗺️ Mapa Mental</span>
        {author && <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>Gerado por: {author}</span>}
        <span style={{ flex: 1 }} />
        <button style={btn} onClick={() => setScale(s => Math.max(0.35, s / 1.2))}>−</button>
        <button style={btn} onClick={() => setScale(s => Math.min(2.2, s * 1.2))}>+</button>
        <button style={btn} onClick={() => { setScale(1); setTx(0); setTy(0); }}>Recentrar</button>
        <button style={btn} onClick={() => generate(true)}>↻ Regerar</button>
      </div>
      {panel && (
        <div style={{ margin: "0 12px 10px", padding: "12px 14px", background: "rgba(124,77,255,.07)", border: "1px solid rgba(124,77,255,.35)", borderRadius: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
            <span style={{ fontSize: "13.5px", fontWeight: 700 }}>{panel.title}</span>
            <span style={{ flex: 1 }} />
            <button onClick={() => { expSeq.current++; setPanel(null); }} style={{ background: "transparent", border: "none", color: "var(--text-muted)", fontSize: "15px", cursor: "pointer", lineHeight: 1 }}>✕</button>
          </div>
          <div style={{ fontSize: "13px", lineHeight: 1.6, color: "#c9d4e3" }}>
            {panel.body.split("\n").map(s => s.trim()).filter(Boolean).map((p, i) => <p key={i} style={{ margin: "0 0 6px" }}>{p}</p>)}
            {panel.author && <div style={{ marginTop: "6px", fontSize: "11.5px", color: "var(--text-muted)" }}>Explicação da Meggy · Gerado por: {panel.author}</div>}
          </div>
        </div>
      )}
      {batch && (
        <div style={{ margin: "0 12px 10px", padding: "9px 14px", background: "rgba(124,77,255,.10)", border: "1px solid rgba(124,77,255,.35)", borderRadius: "12px", fontSize: "12.5px", color: "#c9d4e3" }}>{batch}</div>
      )}
      <div
        style={{ overflow: "hidden", flex: 1, minHeight: "300px", touchAction: "none", cursor: "grab" }}
        onPointerDown={(e) => { if ((e.target as Element).closest && (e.target as Element).closest("g")) return; dragRef.current = { x: e.clientX, y: e.clientY, tx, ty }; (e.currentTarget as Element).setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const d = dragRef.current; if (!d) return; setTx(d.tx + (e.clientX - d.x)); setTy(d.ty + (e.clientY - d.y)); }}
        onPointerUp={() => { dragRef.current = null; }}
        onWheel={(e) => { setScale(s => Math.min(2.2, Math.max(0.35, s * (e.deltaY < 0 ? 1.1 : 0.9)))); }}
      >
        {L && (
          <svg width="100%" height="100%" viewBox={`0 0 ${L.W} ${L.H}`} preserveAspectRatio="xMidYMid meet">
            <g transform={`translate(${tx},${ty}) scale(${scale})`}>
              {L.links.map((lk, i) => {
                const x1 = lk.p.cx + (lk.c.cx > lk.p.cx ? lk.p.w / 2 : -lk.p.w / 2);
                const x2 = lk.c.cx + (lk.c.cx > lk.p.cx ? -lk.c.w / 2 : lk.c.w / 2);
                const mx = (x1 + x2) / 2;
                return <path key={i} d={`M ${x1} ${lk.p.cy} C ${mx} ${lk.p.cy}, ${mx} ${lk.c.cy}, ${x2} ${lk.c.cy}`} fill="none" stroke={`hsl(${lk.color},70%,62%)`} strokeWidth={2} opacity={0.75} />;
              })}
              {L.nodes.map(n => nodeSvg(n, false))}
              {nodeSvg(L.centro, true)}
            </g>
          </svg>
        )}
      </div>
      <div style={{ padding: "6px 12px", fontSize: "11.5px", color: "var(--text-muted)" }}>
        Arrasta para mover · clica num nó e a Meggy explica · num ramo gera o ramo todo · no centro gera tudo · na seta ▸/▾ recolhes ou expandes
      </div>
    </div>
  );
}
