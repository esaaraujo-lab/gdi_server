// ═══════════════════════════════════════════════════════════════
// Home Page — Grid de drives + navegação de pastas + player inline (v1.5.0)
// Replica do _playVideoInline da web (layout Alfacon 2 colunas)
// + IA Local (WebLLM via WebGPU) com fallback para nuvem
// ═══════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { Update } from "@tauri-apps/plugin-updater";
import { aiCacheGet, aiCacheSave, aiGenerate, fetchText, extractPdfText, downloadToTemp, saveUserState, getUserState, listFolder, downloadLesson, downloadStatus, cancelDownload, bankGet, type DownloadProgressEvent } from "../lib/api";
import { convertFileSrc } from "@tauri-apps/api/core";
import {
  hasLocalAIConfigured,
  isPopupDismissed,
  dismissPopup,
  setSelectedModel as localAiSetSelectedModel,
  ensureModelLoaded,
  localChat,
  checkWebGPU,
  getDefaultAiMode,
  setDefaultAiMode,
} from "../lib/local-ai";
import AIInstallPopup from "../components/AIInstallPopup";
import LlamaManager from "../components/LlamaManager";
import MeggyChat from "../components/MeggyChat";
import MindMapPanel from "../components/MindMapPanel";
import { ownTranscOnly } from "../lib/transc";
import PlansPanel from "../components/PlansPanel";
import { llamaChat as llamaLocalChat, llamaStatus, llamaStart, getLlamaModel, llamaBinaryExists, llamaDownloadBinary, llamaModels, llamaDownloadModel, llamaListModels, setLlamaModel } from "../lib/llama-bridge";

interface Drive { index: number; name: string; }
interface FileItem { name: string; mime_type: string; id: string; link: string | null; size: number; }

const BASE_URL = "https://educa.eu.org";

// ★ v1.9.10: sessão expirada — o Rust devolve "AUTH:401" (api.rs); qualquer
// chamada que o vir volta p/ a tela de login (uma única vez por sessão).
let sessionExpiredHandled = false;
function isAuthError(e: unknown): boolean {
  return String(e || "").includes("AUTH:401");
}
// ★ v1.9.10: normaliza o resume do servidor: número (escalar) ou {t} (web).
function resumeSeconds(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v && typeof v === "object") {
    const t = (v as Record<string, unknown>).t;
    if (typeof t === "number" && Number.isFinite(t)) return t;
  }
  return 0;
}
function isWatchedValue(v: unknown): boolean {
  return v === true || (v !== null && typeof v === "object");
}
// ★ v1.9.10: caminho estável da aula (o servidor filtra chaves-URL do
// watched; o link de playback muda — o caminho não).
function lessonPathOf(file: { name: string } | null | undefined, currentFolderPath: string): string {
  if (!file) return "";
  const parts = currentFolderPath.split("/").filter(Boolean);
  return "/" + [...parts, file.name].join("/");
}
// ★ v1.9.10: nome do curso pela heurística do mobile (v2.5.1): o segmento
// mais fundo que não é módulo/aula/parte/número.
function extractCourseName(path: string): string {
  const parts = path.split("/").filter(Boolean).slice(1); // tira o "N:"
  const isModuleOrLesson = (s: string) =>
    /m[oó]dulo/i.test(s) || /^aula/i.test(s) || /parte/i.test(s) ||
    /^\d+\s*[-–_.]/.test(s) || /^\d+$/.test(s);
  for (let i = parts.length - 1; i >= 0; i--) {
    const seg = decodeURIComponent(parts[i]).replace(/\+/g, " ");
    if (seg.length < 3) continue;
    if (isModuleOrLesson(seg)) continue;
    return seg;
  }
  return parts.length ? decodeURIComponent(parts[parts.length - 1]).replace(/\+/g, " ") : "";
}
// ★ v1.9.10: título da aula = nome do TEMA (pasta), nunca "Videoaula"
// (regra do cartão Continuar do mobile, R29).
function lessonThemeName(h: { name?: string; path?: string }): string {
  const raw = h.name || h.path?.split("/").pop()?.replace(/\.\w+$/, "") || "Aula";
  const base = decodeURIComponent(raw).replace(/\+/g, " ").trim();
  if (/^(videoaula|video)$/i.test(base) || /^\d+\s*[-–_.]?\s*(videoaula|video)$/i.test(base)) {
    const parts = (h.path || "").split("/").filter(Boolean);
    if (parts.length >= 2) return decodeURIComponent(parts[parts.length - 2]).replace(/\+/g, " ");
  }
  return base;
}
type HistoryEntry = { name?: string; path?: string; link?: string; at?: number; course_path?: string };
// ★ v1.9.10: agrupa o histórico por curso/drive e fica só com a aula mais
// recente de cada um. Chave: course_path do servidor quando há; senão
// drive + nome do curso (heurística).
function groupHistoryByCourse(hist: HistoryEntry[]): HistoryEntry[] {
  const ordered = [...hist].filter((h) => h.path).sort((a, b) => (b.at || 0) - (a.at || 0));
  const seen = new Map<string, HistoryEntry>();
  for (const h of ordered) {
    const key = h.course_path || ("/" + (h.path || "").split("/").filter(Boolean)[0] + ":" + extractCourseName(h.path || ""));
    if (!seen.has(key)) seen.set(key, h);
  }
  return [...seen.values()];
}

// ★ v1.9.11: downloads offline de aulas — estado partilhado entre a lista
// de pastas e o PlayerView; o progresso chega por evento "download-progress"
// do Rust (ver api.rs download_lesson). Uma só instância vive no Home e
// desce por props p/ o PlayerView — dois hooks separados divergiam.
type DownloadState = { status: "downloading" | "done" | "cancelled" | "error"; received: number; total: number; path?: string | null };
function useDownloads() {
  const [downloads, setDownloads] = useState<Record<string, DownloadState>>({});
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    listen<DownloadProgressEvent>("download-progress", (event) => {
      const p = event.payload;
      setDownloads((prev) => ({
        ...prev,
        [p.lesson_path]: p.cancelled
          ? { status: "cancelled", received: 0, total: 0 }
          : p.error
            ? { status: "error", received: p.received, total: p.total }
            : p.done
              ? { status: "done", received: p.received, total: p.total, path: p.path }
              : { status: "downloading", received: p.received, total: p.total },
      }));
    }).then((fn) => { unlisten = fn; }).catch(() => { /* sem eventos — os botões continuam a funcionar */ });
    return () => { unlisten?.(); };
  }, []);
  const startDownload = useCallback(async (url: string, lessonPath: string, fileName: string) => {
    setDownloads((prev) => ({ ...prev, [lessonPath]: { status: "downloading", received: 0, total: 0 } }));
    try {
      await downloadLesson(url, lessonPath, fileName);
    } catch (e) {
      setDownloads((prev) => ({ ...prev, [lessonPath]: { status: "error", received: 0, total: 0 } }));
      throw e;
    }
  }, []);
  const checkDownloaded = useCallback(async (lessonPath: string) => {
    try {
      const st = await downloadStatus(lessonPath);
      if (st.downloaded) {
        setDownloads((prev) => ({ ...prev, [lessonPath]: { status: "done", received: st.size, total: st.size, path: st.path } }));
      }
      return st;
    } catch (_) {
      return { downloaded: false, path: null as string | null, size: 0 };
    }
  }, []);
  return { downloads, startDownload, checkDownloaded };
}

// ─── Markdown → HTML (v1.6.9: fixed HTML entity bug — don't double-escape &entities;) ───
function mdToHtml(md: string): string {
  if (!md) return "";
  // ★ v1.6.9: Escape < and > but DON'T escape & that's already part of an HTML entity
  // The old code did .replace(/&/g, "&amp;") which turned &ccedil; into &amp;ccedil; (rendered as literal text)
  let h = md
    .replace(/&(?!#?\w+;)/g, "&amp;")  // only escape & NOT followed by entity (word or #digits + ;)
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Code blocks (```...```)
  h = h.replace(/```([\s\S]*?)```/g, (_, c) =>
    `<pre style="background:rgba(255,255,255,0.05);padding:12px;border-radius:8px;overflow:auto;font-size:13px;margin:10px 0;">${c.trim()}</pre>`);

  // Headers
  h = h.replace(/^#### (.+)$/gm, '<h4 style="margin:14px 0 6px;font-size:15px;color:#e6edf3;">$1</h4>');
  h = h.replace(/^### (.+)$/gm, '<h3 style="margin:16px 0 8px;font-size:16px;color:#e6edf3;">$1</h3>');
  h = h.replace(/^## (.+)$/gm, '<h2 style="margin:18px 0 10px;font-size:18px;color:#ff8b9f;">$1</h2>');
  h = h.replace(/^# (.+)$/gm, '<h1 style="margin:20px 0 12px;font-size:22px;color:#ff8b9f;">$1</h1>');

  // Bold + italic + inline code
  h = h.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  h = h.replace(/`([^`]+)`/g, '<code style="background:rgba(255,255,255,0.08);padding:1px 4px;border-radius:3px;font-size:13px;">$1</code>');
  h = h.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  // Lists
  h = h.replace(/^(?:- |\* )(.+)$/gm, '<li style="margin:4px 0 4px 18px;list-style:disc;">$1</li>');
  h = h.replace(/^\d+\. (.+)$/gm, '<li style="margin:4px 0 4px 22px;list-style:decimal;">$1</li>');

  // Paragraphs / line breaks
  h = h.replace(/\n\n+/g, '</p><p style="margin:8px 0;">');
  h = h.replace(/\n/g, "<br>");
  return `<p style="margin:8px 0;">${h}</p>`;
}

// ─── Parse questions JSON (robust) ───
interface QuizQuestion {
  type: "mc" | "tf";
  statement: string;
  options: string[];
  correct: number;
  explanation: string;
  legalText: string;
  fundamentacao: string;
}

function parseQuestions(resp: string): QuizQuestion[] {
  if (!resp) return [];
  let arr: unknown = null;
  try { arr = JSON.parse(resp); } catch (_) {
    const m = resp.match(/\[[\s\S]*\]/);
    if (m) { try { arr = JSON.parse(m[0]); } catch (__) { arr = null; } }
  }
  if (!Array.isArray(arr)) return [];
  return (arr as Record<string, unknown>[])
    .map((q): QuizQuestion | null => {
      const options = Array.isArray(q.options) ? (q.options as unknown[]).map(String) : null;
      const correctNum = Number(q.correct ?? 0);
      const legalText = String(q.legalText ?? q.fundamentacao ?? "");
      const fundamentacao = String(q.fundamentacao ?? "");
      const explanation = String(q.explanation ?? "");
      const statement = String(q.statement ?? "");
      if (q.type === "tf" || (!options && q.correct !== undefined)) {
        return {
          type: "tf",
          statement,
          options: ["Certo", "Errado"],
          correct: Math.max(0, Math.min(1, isNaN(correctNum) ? 0 : correctNum)),
          explanation,
          legalText,
          fundamentacao,
        };
      }
      if (options) {
        return {
          type: "mc",
          statement,
          options,
          correct: Math.max(0, Math.min(options.length - 1, isNaN(correctNum) ? 0 : correctNum)),
          explanation,
          legalText,
          fundamentacao,
        };
      }
      return null;
    })
    .filter((q): q is QuizQuestion => q !== null);
}

// ─── Format seconds → m:ss or h:mm:ss ───
function fmtTime(s: number): string {
  if (!isFinite(s)) return "00:00";
  s = Math.floor(s);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
    : `${m}:${String(sec).padStart(2, "0")}`;
}

// ─── Format bytes → "1.2 GB" / "340 MB" (barra de download, v1.9.11) ───
function fmtBytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  if (n >= 1024 * 1024 * 1024) return `${(n / 1024 / 1024 / 1024).toFixed(1)} GB`;
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(0)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${n} B`;
}

// ─── Semantic version comparison (returns -1 / 0 / 1) ───
function compareVersions(a: string, b: string): number {
  const pa = (a || "0").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = (b || "0").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

// ★ v1.9.22-fix: a plataforma é a do SO real (antes era sempre windows — o
// Mac/Linux recebiam a versão Windows). Função ao nível do módulo para
// a usarem o Home (checkForUpdates) e o PlayerView (useAltPlayer): na
// 1.9.22 estava aninhada dentro do Home e o PlayerView não a via — o
// `tsc` falhava com "Cannot find name 'desktopPlatform'" e a CI #78
// caía nas 3 plataformas em segundos, antes do Rust sequer arrancar.
function desktopPlatform(): string {
  const ua = navigator.userAgent || "";
  if (/Macintosh|Mac OS X/.test(ua)) return "macos";
  if (/Linux/.test(ua)) return "linux";
  return "windows";
}

// ─── Strip AI chain-of-thought / reasoning from response (v1.9.1) ───
// Some AI models (DeepSeek-R1, Qwen with thinking, etc.) return reasoning text
// wrapped in §§...§§ or <think>...</think> or just prepend it before the actual answer.
// This function removes those blocks and returns only the final answer.
function stripAiReasoning(text: string): string {
  if (!text) return "";
  let cleaned = text;
  // Remove §§...§§ blocks (DeepSeek-R1 style)
  cleaned = cleaned.replace(/§§[\s\S]*?§§/g, "");
  // Remove <think>...</think> blocks
  cleaned = cleaned.replace(/<think>[\s\S]*?<\/think>/g, "");
  // Remove <reasoning>...</reasoning> blocks
  cleaned = cleaned.replace(/<reasoning>[\s\S]*?<\/reasoning>/g, "");
  // If text starts with "Okay," or "Let's" (common CoT prefixes), find the first markdown header
  // and trim everything before it
  const mdHeaderMatch = cleaned.match(/^#{1,6}\s/m);
  if (mdHeaderMatch && (cleaned.startsWith("Okay") || cleaned.startsWith("Let's") || cleaned.startsWith("First"))) {
    const idx = cleaned.indexOf(mdHeaderMatch[0]);
    if (idx > 0) cleaned = cleaned.substring(idx);
  }
  // If it starts with "Let me" or similar reasoning, and has a "---" separator, trim before it
  if (cleaned.startsWith("Let me") || cleaned.startsWith("First") || cleaned.startsWith("Now")) {
    const sepIdx = cleaned.indexOf("\n---\n");
    if (sepIdx > 0 && sepIdx < cleaned.length / 2) {
      cleaned = cleaned.substring(sepIdx + 5);
    }
  }
  return cleaned.trim();
}

// ═══════════════════════════════════════════════════════════════
// Main Home component
// ═══════════════════════════════════════════════════════════════
export default function Home({ onLogout }: { onLogout: () => void }) {
  const [drives, setDrives] = useState<Drive[]>([]);
  const [currentDrive, setCurrentDrive] = useState<Drive | null>(null);
  const [currentPath, setCurrentPath] = useState<string>("");
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"home" | "drives" | "browse" | "player" | "simulado" | "planos">("home");
  const [playlist, setPlaylist] = useState<FileItem[]>([]);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [userState, setUserState] = useState<Record<string, unknown>>({});
  const [updateAvailable, setUpdateAvailable] = useState<string | null>(null);
  // ★ Auto-update (plugin updater): objecto Update guardado p/ instalar
  // DENTRO da app; progresso do download 0..100; flag de instalação.
  const [updateObj, setUpdateObj] = useState<Update | null>(null);
  const [updateProgress, setUpdateProgress] = useState<number | null>(null);
  const [installingUpdate, setInstallingUpdate] = useState(false);
  // ★ v1.9.10: URL de download da release Windows (vem de /api/apps/latest)
  const [updateDownloadUrl, setUpdateDownloadUrl] = useState<string | null>(null);
  // ★ v1.9.10: guarda p/ a migração de chaves correr uma só vez por sessão.
  const keysMigratedRef = useRef(false);
  // ★ v1.9.11: downloads offline — uma instância p/ a lista e o player.
  const { downloads, startDownload, checkDownloaded } = useDownloads();

  // ─── v1.5.0 — Local AI state ───
  // ★ v1.8.0: aiMode now has 3 options: "cloud" (worker), "local" (WebLLM), "llama" (llama.cpp)
  // ★ v1.9.11: o padrão é a última escolha explícita guardada em localStorage
  // ("meggy-ai-default-mode"). Sem escolha guardada, o comportamento antigo:
  // WebLLM se configurado, senão nuvem. O modo llama agora entra na lógica.
  const [aiMode, setAiMode] = useState<"local" | "cloud" | "llama">(() => {
    const saved = getDefaultAiMode();
    if (saved === "llama" || saved === "cloud") return saved;
    return hasLocalAIConfigured() ? "local" : "cloud";
  });
  const [localAiReady, setLocalAiReady] = useState<boolean>(hasLocalAIConfigured());
  const [showAIPopup, setShowAIPopup] = useState<boolean>(false);
  const [showLlamaManager, setShowLlamaManager] = useState<boolean>(false);
  const [llamaReady, setLlamaReady] = useState<boolean>(false);
  const [showMeggyChat, setShowMeggyChat] = useState<boolean>(false);
  // ★ v1.9.11: aviso visível quando o padrão llama não arranca e o app cai p/ a nuvem.
  const [aiFallbackNotice, setAiFallbackNotice] = useState<string | null>(null);
  // ★ v1.9.16: progresso da preparação automática da IA local (llama).
  const [llamaSetupMsg, setLlamaSetupMsg] = useState<string | null>(null);

  // Show the install popup on first launch (if not dismissed).
  useEffect(() => {
    // ★ v1.9.11: com o padrão llama já escolhido, o popup do WebLLM não volta a aparecer.
    // ★ v1.9.16: sem padrão guardado, a IA local (llama) prepara-se sozinha
    // no arranque — o popup do WebLLM também não aparece nesse caso.
    if (!isPopupDismissed() && !hasLocalAIConfigured() && getDefaultAiMode() !== "llama" && getDefaultAiMode() !== null) {
      setShowAIPopup(true);
    }
    // Refresh localAiReady whenever popup closes (user may have chosen a model).
  }, []);

  // ★ v1.9.16: IA local (llama) 100% automática — sem gestor, sem cliques
  // (ordem do Elton 2026-12-04: "o sistema tem que arrancar sozinho; se não
  // tiver, baixa o modelo de maior tamanho, instala e já ativa o modelo").
  // No arranque, com o padrão llama OU sem padrão guardado, a app trata de
  // tudo: descarrega o binário se faltar, descarrega o MAIOR modelo do
  // catálogo se não houver nenhum utilizável, arranca o servidor e activa
  // o modo local. Durante a preparação a Meggy responde pela nuvem; quando
  // o servidor fica pronto, o modo muda sozinho para llama. Se falhar
  // (rede/disco), cai para a nuvem com aviso — nunca fica pendurado.
  // (A v1.9.11 só arrancava com um modelo já guardado à mão no gestor —
  // sem ele, dava erro e pedia intervenção manual.)
  const llamaProvisionStarted = useRef(false);
  useEffect(() => {
    const def = getDefaultAiMode();
    if (def && def !== "llama") return;
    if (llamaProvisionStarted.current) return;
    llamaProvisionStarted.current = true;
    let alive = true;
    (async () => {
      try {
        const st = await llamaStatus();
        if (!alive) return;
        if (st.running) { setLlamaReady(true); setAiMode("llama"); return; }
        if (!(await llamaBinaryExists())) {
          setLlamaSetupMsg("A preparar a IA local: a descarregar o motor (llama.cpp)…");
          await llamaDownloadBinary();
          if (!alive) return;
        }
        const downloaded = await llamaListModels().catch(() => [] as string[]);
        const catalog = await llamaModels();
        const saved = getLlamaModel();
        let model = saved && downloaded.includes(saved.filename)
          ? catalog.find((m) => m.filename === saved.filename)
          : undefined;
        if (!model) model = [...catalog].sort((a, b) => b.size_mb - a.size_mb)[0];
        if (!model) throw new Error("catálogo de modelos vazio");
        const gpuLayers = saved && saved.filename === model.filename ? saved.gpuLayers : model.recommended_gpu_layers;
        if (!downloaded.includes(model.filename)) {
          setLlamaSetupMsg(`A preparar a IA local: a descarregar o modelo ${model.label} (~${(model.size_mb / 1000).toFixed(1).replace(".", ",")} GB) — podes continuar a usar a app; a Meggy responde pela nuvem entretanto.`);
          await llamaDownloadModel(model.url, model.filename, model.size_mb);
          if (!alive) return;
        }
        setLlamaSetupMsg("A preparar a IA local: a arrancar o servidor…");
        await llamaStart(`${st.models_dir}/${model.filename}`, gpuLayers);
        if (!alive) return;
        setLlamaModel(model.filename, gpuLayers);
        if (!getDefaultAiMode()) setDefaultAiMode("llama");
        setAiMode("llama");
        setLlamaReady(true);
        setLlamaSetupMsg(null);
      } catch (e) {
        if (!alive) return;
        setLlamaSetupMsg(null);
        setAiMode("cloud");
        setAiFallbackNotice("A IA local (llama.cpp) não ficou pronta — a Meggy está a responder pela IA da Nuvem. Verifica a ligação à internet e o espaço em disco e reabre a app para tentar de novo.");
      }
    })();
    return () => { alive = false; };
  }, []);

  function handleChooseLocal(modelId: string) {
    localAiSetSelectedModel(modelId);
    setLocalAiReady(true);
    setAiMode("local");
    // ★ v1.9.11: a IA local activada passa a ser o padrão de arranque.
    setDefaultAiMode("local");
    dismissPopup();
    setShowAIPopup(false);
  }

  function handleChooseCloud() {
    // User explicitly chose cloud — keep current selection if any, but switch mode.
    setAiMode("cloud");
    // ★ v1.9.11: a escolha explícita passa a ser o padrão de arranque.
    setDefaultAiMode("cloud");
    dismissPopup();
    setShowAIPopup(false);
  }

  function handleClosePopup() {
    // "Ver depois" — dismiss without choosing.
    dismissPopup();
    setShowAIPopup(false);
  }

  // RX470 fix (1.9.10): abrir o LlamaManager a partir do popup de IA Local
  // (quando o WebLLM nao carrega na placa, ex.: RX470).
  function handleOpenLlamaFromPopup() {
    setShowAIPopup(false);
    setShowLlamaManager(true);
  }

  function handleToggleAI() {
    // ★ v1.8.0: Cycle through 3 modes: cloud → local (WebLLM) → llama (llama.cpp) → cloud
    // ★ v1.9.11: cada mudança real de modo passa a ser o padrão de arranque
    // (a última escolha explícita); abrir o popup/gestor sem escolher não muda o padrão.
    if (aiMode === "cloud") {
      if (localAiReady) {
        setAiMode("local");
        setDefaultAiMode("local");
      } else {
        setShowAIPopup(true);
      }
    } else if (aiMode === "local") {
      // Switch to llama if ready, otherwise open LlamaManager
      if (llamaReady) {
        setAiMode("llama");
        setDefaultAiMode("llama");
      } else {
        setShowLlamaManager(true);
      }
    } else {
      // llama → cloud
      setAiMode("cloud");
      setDefaultAiMode("cloud");
    }
  }

  function handleManageAI() {
    // ★ v1.8.0: Open the appropriate manager based on current mode
    if (aiMode === "llama") {
      setShowLlamaManager(true);
    } else {
      setShowAIPopup(true);
    }
  }

  function handleChooseLlama(modelLabel: string) {
    setLlamaReady(true);
    setAiMode("llama");
    // ★ v1.9.11: o llama activado passa a ser o padrão de arranque.
    setDefaultAiMode("llama");
    setShowLlamaManager(false);
    console.log("Llama ready:", modelLabel);
  }

  // ★ v1.9.21: a flag module-scope nunca era reposta — após a 1.ª expiração
  // + re-login no mesmo processo, os 401 nunca mais voltavam ao login.
  // O Home monta a cada login novo, por isso o reset vive no efeito de mount.
  useEffect(() => { sessionExpiredHandled = false; loadDrives(); loadUserState(); checkForUpdates(); checkPluginUpdate(); }, []);

  // ★ v1.9.11: ao abrir uma pasta, marca as aulas já baixadas (✓ Baixado)
  // sem bloquear a lista — cada check é só uma leitura ao disco.
  useEffect(() => {
    if (view !== "browse" || files.length === 0) return;
    let alive = true;
    (async () => {
      for (const f of files) {
        if (!alive) return;
        const isMedia = f.mime_type.startsWith("video/") || f.mime_type.startsWith("audio/") ||
          f.name.endsWith(".mp4") || f.name.endsWith(".mp3") || f.name.endsWith(".m4a");
        if (!isMedia) continue;
        await checkDownloaded(lessonPathOf(f, currentPath));
      }
    })();
    return () => { alive = false; };
  }, [view, files]);

  async function loadDrives() {
    try {
      const result = await invoke<Drive[]>("get_drives");
      setDrives(result);
    } catch (e) {
      console.error("loadDrives", e);
      setError(String(e));
    }
  }

  // ★ v1.9.10: 401 = sessão expirada (cookie de 7 dias). Nunca mostrar
  // "lista vazia": volta p/ a tela de login (uma vez por sessão).
  // ★ v1.9.21: faltava o onLogout() — o PlayerView já o tinha, o Home não:
  // a sessão expirava, o cookie limpava-se, mas a app ficava no Home com
  // a sessão morta e sem maneira de voltar ao login.
  async function handleSessionExpired() {
    if (sessionExpiredHandled) return;
    sessionExpiredHandled = true;
    console.warn("[session] expirada — voltar p/ o login");
    try { await logout(); } catch (_) { /* ignore */ }
    onLogout();
  }

  // ★ v1.6.0: Load user state (history, resume, watched) for "Continue Assistindo"
  // ★ v1.9.10: 401 → login; outro erro → mantém o estado anterior. Migra as
  // chaves link→path (uma vez) p/ o resume/watched deixarem de ser URLs.
  async function loadUserState() {
    try {
      const state = await getUserState();
      console.log("[loadUserState] state keys:", Object.keys(state || {}));
      setUserState(state as Record<string, unknown>);
      migrateStateKeys(state as Record<string, unknown>);
    } catch (e) {
      if (isAuthError(e)) { handleSessionExpired(); return; }
      console.error("[loadUserState] ERROR (mantém o estado anterior):", e);
    }
  }

  // ★ v1.9.10: traduz watched/resume com chave = link de playback p/ chave =
  // caminho da aula, usando o histórico (que tem path + link). As chaves
  // antigas ficam no blob (inertes — o servidor filtra URLs do watched);
  // as novas gravações já usam caminho (markWatched/saveResumePosition).
  function migrateStateKeys(state: Record<string, unknown>) {
    if (keysMigratedRef.current) return;
    keysMigratedRef.current = true;
    try {
      if ((state as Record<string, unknown>).keysMigrated) return;
      const history = (state.history as HistoryEntry[]) || [];
      const linkToPath = new Map<string, string>();
      for (const h of history) if (h.link && h.path) linkToPath.set(h.link, h.path);
      if (!linkToPath.size) return;
      const remap = (m: Record<string, unknown> | undefined): Record<string, unknown> | null => {
        if (!m || typeof m !== "object") return null;
        let changed = false;
        const out: Record<string, unknown> = {};
        for (const k of Object.keys(m)) {
          const p = linkToPath.get(k);
          if (p && p !== k) { out[p] = m[k]; changed = true; } else out[k] = m[k];
        }
        return changed ? out : null;
      };
      const watched = remap(state.watched as Record<string, unknown>);
      const resume = remap(state.resume as Record<string, unknown>);
      const durations = remap(state.durations as Record<string, unknown>);
      if (!watched && !resume && !durations) return;
      const patch: Record<string, unknown> = { ...state, keysMigrated: true };
      if (watched) patch.watched = watched;
      if (resume) patch.resume = resume;
      if (durations) patch.durations = durations;
      saveUserState(patch).catch(() => { /* ignore */ });
    } catch (_) { /* best-effort */ }
  }

  // ★ v1.9.10: Check for app updates NO endpoint da plataforma — a release
  // mais recente do repo é do Android (native-v2.7.47) e o banner antigo lia
  // a tag sem filtro de plataforma (404 em desktop-v2.7.47). Nunca mais
  // consultar .../releases (nem o latest.json partilhado — ver tauri.conf.json).
  // ★ v1.9.10 gambiarra (ordem do Elton 2026-11-24): se o endpoint não
  // devolver a tag nova, o app mostra o instalador da TAG ANTIGA
  // (desktop-v1.9.9) em vez de ficar sem link (era o 404/302). Nunca oferece
  // downgrade: só vale p/ quem está na 1.9.9 ou abaixo.
  function fallbackToOldTag() {
    const currentVersion: string = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.0.0";
    if (compareVersions("1.9.9", currentVersion) < 0) return;
    setUpdateAvailable("1.9.9");
    setUpdateDownloadUrl("https://github.com/esaaraujo-lab/gdi_server/releases/download/desktop-v1.9.9/Meggy_1.9.9_x64_en-US.msi");
  }
  // ★ v1.9.21: a plataforma é a do SO real (antes era sempre windows — o
  // Mac/Linux recebiam a versão Windows). O servidor .133 ainda não conhece
  // `macos` (o mapa só tem windows/linux) — nesse caso cai-se no pedido
  // windows, que é o comportamento actual; quando o worker .134 trouxer o
  // `macos`, o pedido certo passa a responder. (desktopPlatform vive agora
  // ao nível do módulo — ver acima — para o PlayerView também a usar.)
  async function checkForUpdates() {
    try {
      const platform = desktopPlatform();
      let resp = await fetch(`${BASE_URL}/api/apps/latest?platform=${platform}`);
      let data = await resp.json();
      if ((!data || !data.ok) && platform !== "windows") {
        resp = await fetch(`${BASE_URL}/api/apps/latest?platform=windows`);
        data = await resp.json();
      }
      if (!data || !data.ok || !data.version) { fallbackToOldTag(); return; }
      const latestVersion: string = String(data.version);
      const currentVersion: string = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.0.0";
      // Semantic comparison: only show update if latest > current
      const cmp = compareVersions(latestVersion, currentVersion);
      if (cmp > 0) {
        setUpdateAvailable(latestVersion);
        if (data.download_url) setUpdateDownloadUrl(String(data.download_url));
      }
    } catch (_) { fallbackToOldTag(); }
  }

  // ★ Auto-update (plugin Tauri updater): verifica o latest.json assinado
  // no endpoint configurado (plugins.updater). v1.9.10: o endpoint partilhado
  // .../releases/latest/download/latest.json foi REMOVIDO do tauri.conf.json
  // (302 → 404 sempre que a release mais recente é do Android) — o plugin
  // fica dormente até existir um latest.json só do desktop (pendência).
  // Falha = silencioso: fica o aviso clássico acima (agora pelo endpoint).
  async function checkPluginUpdate() {
    try {
      const { check } = await import("@tauri-apps/plugin-updater");
      const update = await check();
      if (update) {
        setUpdateObj(update);
        setUpdateAvailable(update.version);
      }
    } catch (e) {
      console.log("[updater] check do plugin falhou (fica o aviso GitHub):", e);
    }
  }

  // ★ v1.6.0: Download and install update
  // Agora instala DENTRO da app via plugin updater: download com progresso,
  // verificação de assinatura, instalação e relaunch. Se o plugin não tiver
  // update guardado ou falhar, recai p/ o comportamento antigo (abrir a
  // página da release no browser).
  async function downloadUpdate() {
    if (!updateAvailable) return;
    if (updateObj) {
      try {
        setInstallingUpdate(true);
        let downloaded = 0;
        let contentLength = 0;
        await updateObj.downloadAndInstall((event) => {
          if (event.event === "Started") {
            contentLength = event.data.contentLength ?? 0;
            setUpdateProgress(0);
          } else if (event.event === "Progress") {
            downloaded += event.data.chunkLength;
            if (contentLength > 0) {
              setUpdateProgress(Math.min(100, Math.round((downloaded / contentLength) * 100)));
            }
          } else if (event.event === "Finished") {
            setUpdateProgress(100);
          }
        });
        const { relaunch } = await import("@tauri-apps/plugin-process");
        await relaunch();
        return;
      } catch (e) {
        console.error("[updater] download/instalação falhou — fallback p/ página da release:", e);
        setInstallingUpdate(false);
        setUpdateProgress(null);
        setUpdateObj(null);
      }
    }
    // Fallback clássico: baixar o MSI direto do endpoint (nunca montar
    // desktop-v${versão} a partir de uma tag lida sem filtro — era o 404).
    const url = updateDownloadUrl || `https://github.com/esaaraujo-lab/gdi_server/releases/tag/desktop-v${updateAvailable}`;
    try {
      const { open } = await import("@tauri-apps/plugin-shell");
      await open(url);
    } catch (_) {
      window.open(url, "_blank");
    }
  }

  const loadFolder = useCallback(async (drive: Drive, path: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invoke<FileItem[]>("list_folder", {
        driveIndex: drive.index,
        path: path || null,
      });
      setFiles(result);
      if (result.length === 0) setError("Pasta vazia.");
    } catch (e) {
      // ★ v1.9.10 (auditoria de rotas): 401 = sessão expirada → login.
      if (isAuthError(e)) { setLoading(false); handleSessionExpired(); return; }
      console.error("loadFolder", e);
      setError(String(e));
      setFiles([]);
    }
    setLoading(false);
  }, []);

  async function openDrive(drive: Drive) {
    setCurrentDrive(drive);
    const rootPath = `/${drive.index}:/`;
    setCurrentPath(rootPath);
    setView("browse");
    await loadFolder(drive, rootPath);
  }

  async function openFolder(file: FileItem) {
    if (!currentDrive) return;
    const newPath = currentPath.endsWith("/")
      ? `${currentPath}${file.name}/`
      : `${currentPath}/${file.name}/`;
    setCurrentPath(newPath);
    await loadFolder(currentDrive, newPath);
  }

  // ★ v1.5.7: navigateToBreadcrumb now exits player view and navigates
  function navigateToBreadcrumb(index: number) {
    if (!currentDrive) return;
    const parts = currentPath.split("/").filter(Boolean);
    if (index < 0 || index >= parts.length) return;
    const newPath = "/" + parts.slice(0, index + 1).join("/") + "/";
    setCurrentPath(newPath);
    setView("browse"); // Exit player view
    setPlaylist([]);
    loadFolder(currentDrive, newPath);
  }

  function backToDrives() {
    setView("drives");
    setFiles([]);
    setCurrentPath("");
    setCurrentDrive(null);
    setError(null);
  }

  function backToBrowse() {
    setView("browse");
    setPlaylist([]);
    setPlayerIndex(0);
  }

  // ★ v1.6.5: Voltar à tela inicial (Home) de qualquer view
  function backToHome() {
    setView("home");
    setFiles([]);
    setPlaylist([]);
    setPlayerIndex(0);
    setCurrentPath("");
    setCurrentDrive(null);
    setError(null);
    // ★ v1.9.2: Reload userState so "Continue Assistindo" shows fresh history/resume
    loadUserState();
  }

  function openPlayer(file: FileItem) {
    // ★ v1.7.0: Smart playlist — check if current folder has multiple media files.
    // If YES → build playlist from current folder only (no interfolder needed).
    // If NO (only 1 video) → use interfolder to load sibling folders.
    const isMediaFile = (f: FileItem) => {
      const isVid = (f.mime_type || "").includes("video") || f.name.endsWith(".mp4");
      const isAud = (f.mime_type || "").includes("audio") || f.name.endsWith(".mp3") || f.name.endsWith(".m4a");
      const clickedIsVideo = file.mime_type.startsWith("video/") || file.name.endsWith(".mp4");
      const clickedIsAudio = file.mime_type.startsWith("audio/") || file.name.endsWith(".mp3") || file.name.endsWith(".m4a");
      if (clickedIsVideo) return isVid;
      if (clickedIsAudio) return isAud;
      return isVid || isAud;
    };
    const folderMedia = files.filter(f => isMediaFile(f) && !f.name.includes(".part-"));
    
    if (folderMedia.length > 1) {
      // ★ v1.7.0: Multiple videos in current folder — build playlist from this folder only
      // Sort by name for logical order (Aula 01, Aula 02, ...)
      folderMedia.sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { numeric: true }));
      const clickedIdx = folderMedia.findIndex(f => 
        f.id === file.id || f.link === file.link || f.name === file.name
      );
      setPlaylist(folderMedia);
      setPlayerIndex(clickedIdx >= 0 ? clickedIdx : 0);
      playerVideoIdRef.current = folderMedia[clickedIdx >= 0 ? clickedIdx : 0]?.id || file.id;
      setView("player");
    } else {
      // ★ Only 1 video in folder — use interfolder to load sibling folders
      setPlaylist([file]);
      setPlayerIndex(0);
      setView("player");
      loadInterfolderPlaylist(file);
    }
  }

  // ★ v1.5.8: Interfolder — carrega vídeos de pastas irmãs (adjacentes)
  // Filtros: (1) ignora pastas "audiocast", (2) se clicou vídeo → só vídeos, se clicou áudio → só áudios
  // Fix: use a ref to prevent playlist restart — the current video ID is tracked
  // and the PlayerView finds the correct index when the playlist updates
  const playerVideoIdRef = useRef<string>("");
  
  async function loadInterfolderPlaylist(currentFile: FileItem): Promise<void> {
    if (!currentDrive || !currentPath) return;
    playerVideoIdRef.current = currentFile.id; // ★ Track which video should be playing
    try {
      const parts = currentPath.split("/").filter(Boolean);
      if (parts.length < 2) return;
      const parentPath = "/" + parts.slice(0, -1).join("/") + "/";
      const parentFiles = await invoke<FileItem[]>("list_folder", {
        driveIndex: currentDrive.index,
        path: parentPath,
      });
      // ★ Filtro 1: Ignorar pastas "audiocast" (e variações)
      const subFolders = parentFiles.filter(f =>
        f.mime_type === "application/vnd.google-apps.folder" &&
        !f.name.toLowerCase().includes("audiocast") &&
        !f.name.toLowerCase().includes("audio cast") &&
        !f.name.toLowerCase().includes("audio-cast")
      );

      // ★ Filtro 2: Determinar tipo de mídia do arquivo clicado
      const clickedIsAudio = currentFile.mime_type.startsWith("audio/") ||
        currentFile.name.endsWith(".mp3") || currentFile.name.endsWith(".m4a");
      const clickedIsVideo = currentFile.mime_type.startsWith("video/") ||
        currentFile.name.endsWith(".mp4");

      const isMediaFile = (f: FileItem) => {
        const isVid = (f.mime_type || "").includes("video") || f.name.endsWith(".mp4");
        const isAud = (f.mime_type || "").includes("audio") || f.name.endsWith(".mp3") || f.name.endsWith(".m4a");
        // Se clicou vídeo → só vídeos; se clicou áudio → só áudios; se não sei → ambos
        if (clickedIsVideo) return isVid;
        if (clickedIsAudio) return isAud;
        return isVid || isAud;
      };

      const collected: FileItem[] = [];
      for (let i = 0; i < subFolders.length; i += 6) {
        const batch = subFolders.slice(i, i + 6);
        const results = await Promise.all(batch.map(folder => {
          const fpath = parentPath + encodeURIComponent(folder.name) + "/";
          return invoke<FileItem[]>("list_folder", { driveIndex: currentDrive.index, path: fpath })
            .then(files => files
              .filter(isMediaFile)
              .filter(f => !f.name.includes(".part-"))
              .map(f => ({ ...f, folder: folder.name } as FileItem & { folder?: string }))
            ).catch(() => []);
        }));
        results.forEach(v => collected.push(...v));
      }
      // Dedup por id
      const seen = new Set<string>();
      const deduped = collected.filter(v => {
        if (seen.has(v.id)) return false;
        seen.add(v.id);
        return true;
      });
      // Sort por folder + name
      deduped.sort((a, b) => {
        const fa = (a as FileItem & { folder?: string }).folder || "";
        const fb = (b as FileItem & { folder?: string }).folder || "";
        return fa.localeCompare(fb) || a.name.localeCompare(b.name);
      });
      // Finalize names
      const cnts: Record<string, number> = {};
      deduped.forEach(v => { cnts[v.name] = (cnts[v.name] || 0) + 1; });
      deduped.forEach(v => {
        const folder = (v as FileItem & { folder?: string }).folder;
        if (cnts[v.name] > 1 && folder) {
          v.name = folder + " - " + v.name;
        }
      });
      // Encontrar índice do vídeo atual — busca por id, depois por link, depois por name
      let newIdx = deduped.findIndex(v => v.id === currentFile.id && currentFile.id);
      if (newIdx < 0 && currentFile.link) {
        newIdx = deduped.findIndex(v => v.link === currentFile.link);
      }
      if (newIdx < 0 && currentFile.name) {
        newIdx = deduped.findIndex(v => v.name === currentFile.name || v.name.endsWith(currentFile.name));
      }
      if (newIdx < 0) newIdx = 0;
      // ★ v1.6.9: Preserve the EXACT link of the currently playing video so videoSrc
      // string stays identical after interfolder loads → video element doesn't reload.
      // The interfolder API call may return a slightly different link format (extra query params,
      // different encoding) which would change videoSrc and cause a reload.
      if (deduped[newIdx] && currentFile.link) {
        deduped[newIdx].link = currentFile.link;
      }
      if (deduped.length > 0) {
        setPlaylist(deduped);
        setPlayerIndex(newIdx);
        playerVideoIdRef.current = deduped[newIdx]?.id || currentFile.id;
      }
    } catch (e) {
      console.warn("Interfolder failed:", e);
    }
  }

  async function logout() {
    await invoke("logout");
    onLogout();
  }

  // ─── Player view ───
  if (view === "player" && currentDrive && playlist.length > 0) {
    return (
      <>
        <PlayerView
          drive={currentDrive}
          folderPath={currentPath}
          playlist={playlist}
          initialIndex={playerIndex}
          desiredIndex={playerIndex}
          playerVideoId={playerVideoIdRef.current}
          onBack={backToBrowse}
          onLogout={logout}
          onNavigateBreadcrumb={navigateToBreadcrumb}
          onHome={backToHome}
          aiMode={aiMode}
          localAiReady={localAiReady}
          onToggleAI={handleToggleAI}
          onManageAI={handleManageAI}
          onLoadInterfolder={loadInterfolderPlaylist}
          downloads={downloads}
          onStartDownload={startDownload}
          onCheckDownloaded={checkDownloaded}
        />
        {showAIPopup && (
          <AIInstallPopup
            onClose={handleClosePopup}
            onChooseLocal={handleChooseLocal}
            onChooseCloud={handleChooseCloud}
            onOpenLlama={handleOpenLlamaFromPopup}
          activeMode={aiMode}
          />
        )}
        {showLlamaManager && (
          <LlamaManager
            onClose={() => setShowLlamaManager(false)}
            onReady={handleChooseLlama}
          />
        )}
        {showMeggyChat && (
          <MeggyChat
            onClose={() => setShowMeggyChat(false)}
            aiMode={aiMode}
            localAiReady={localAiReady}
          />
        )}
      </>
    );
  }

  // ─── Browse view (folder listing) ───
  if (view === "browse") {
    return (
      <>
        <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
          <Header
            onBack={backToDrives}
            onHome={backToHome}
            onLogout={logout}
            breadcrumb={
              <Breadcrumb
                drive={currentDrive}
                path={currentPath}
                onCrumb={navigateToBreadcrumb}
                onRoot={backToDrives}
              />
            }
            aiMode={aiMode}
            localAiReady={localAiReady}
            onToggleAI={handleToggleAI}
            onManageAI={handleManageAI}
          />
          <div style={{ flex: 1, overflow: "auto", padding: "20px" }}>
            {error && (
              <div style={{ textAlign: "center", padding: "20px", color: "var(--pink)", fontSize: "14px" }}>
                ⚠️ {error}
              </div>
            )}
            {loading ? (
              <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>Carregando...</div>
            ) : files.length === 0 && !error ? (
              <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>Pasta vazia.</div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "12px" }}>
                {files.map((file) => (
                  <FileCard
                    key={file.id}
                    file={file}
                    download={downloads[lessonPathOf(file, currentPath)]}
                    onDownload={() => {
                      if (!file.link) return;
                      startDownload(`${BASE_URL}${file.link}`, lessonPathOf(file, currentPath), file.name).catch(() => { /* o estado "error" já mostra no cartão */ });
                    }}
                    onCancelDownload={() => cancelDownload(lessonPathOf(file, currentPath)).catch(() => {})}
                    onClick={() => {
                      const isFolder = file.mime_type === "application/vnd.google-apps.folder";
                      const isVideo = file.mime_type.startsWith("video/") || file.name.endsWith(".mp4");
                      const isAudio = file.mime_type.startsWith("audio/") || file.name.endsWith(".mp3") || file.name.endsWith(".m4a");
                      if (isFolder) openFolder(file);
                      else if (isVideo || isAudio) openPlayer(file);
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
        {showAIPopup && (
          <AIInstallPopup
            onClose={handleClosePopup}
            onChooseLocal={handleChooseLocal}
            onChooseCloud={handleChooseCloud}
            onOpenLlama={handleOpenLlamaFromPopup}
          activeMode={aiMode}
          />
        )}
      </>
    );
  }

  // ─── Plano de Estudos view (v1.9.18) ───
  if (view === "planos") {
    return (
      <>
        <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
          <Header
            onBack={backToHome}
            onHome={null}
            onLogout={logout}
            breadcrumb={<span style={{ color: "var(--text-muted)", fontSize: "14px" }}>📅 Plano de Estudos</span>}
            aiMode={aiMode}
            localAiReady={localAiReady}
            onToggleAI={handleToggleAI}
            onManageAI={handleManageAI}
          />
          <div style={{ flex: 1, overflow: "auto", padding: "24px", width: "100%" }}>
            <PlansPanel onSessionExpired={handleSessionExpired} />
          </div>
        </div>
        {showAIPopup && (
          <AIInstallPopup
            onClose={handleClosePopup}
            onChooseLocal={handleChooseLocal}
            onChooseCloud={handleChooseCloud}
            onOpenLlama={handleOpenLlamaFromPopup}
          activeMode={aiMode}
          />
        )}
      </>
    );
  }

  // ─── Simulado view (v1.9.12) ───
  if (view === "simulado") {
    return (
      <>
        <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
          <Header
            onBack={backToHome}
            onHome={null}
            onLogout={logout}
            breadcrumb={<span style={{ color: "var(--text-muted)", fontSize: "14px" }}>📝 Simulados</span>}
            aiMode={aiMode}
            localAiReady={localAiReady}
            onToggleAI={handleToggleAI}
            onManageAI={handleManageAI}
          />
          <div style={{ flex: 1, overflow: "auto", padding: "24px", width: "100%" }}>
            <SimuladoView onSessionExpired={handleSessionExpired} />
          </div>
        </div>
        {showAIPopup && (
          <AIInstallPopup
            onClose={handleClosePopup}
            onChooseLocal={handleChooseLocal}
            onChooseCloud={handleChooseCloud}
            onOpenLlama={handleOpenLlamaFromPopup}
          activeMode={aiMode}
          />
        )}
      </>
    );
  }

  // ─── Home view (Área do Aluno — rich staging-style) ───
  if (view === "home") {
    const history = (userState.history as HistoryEntry[]) || [];
    const watched = (userState.watched as Record<string, unknown>) || {};
    const resume = (userState.resume as Record<string, unknown>) || {};
    const durations = (userState.durations as Record<string, number>) || {};
    const watchedCount = Object.keys(watched).length;
    // ★ v1.9.10: "Continuar" POR CURSO/DRIVE — a última aula de cada um
    // (o histórico do servidor tem até 500 eventos, com course_path).
    const continuePerCourse = groupHistoryByCourse(history).slice(0, 12);
    const appVersion: string = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "1.6.3";
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";

    // Helper: decode path → { driveName, courseName }
    function parsePath(path?: string): { driveName: string; courseName: string } {
      if (!path) return { driveName: "", courseName: "" };
      try {
        const parts = path.split("/").filter(Boolean);
        const driveIdx = parts[0] ? parseInt(parts[0].replace(":", ""), 10) : -1;
        const driveName = driveIdx >= 0 ? (drives.find((d) => d.index === driveIdx)?.name || "") : "";
        // ★ v1.9.10: nome do curso pela heurística do mobile (antes, parts[2]
        // era um palpite — p/ "/9:/CURSOS 2026/..." o curso é parts[2],
        // p/ "/0:/PF - Agente/..." é parts[1]).
        const courseName = extractCourseName(path);
        return { driveName, courseName };
      } catch (_) { return { driveName: "", courseName: "" }; }
    }

    return (
      <>
        <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
          <Header
            onBack={null}
            onHome={null}
            onLogout={logout}
            breadcrumb={null}
            aiMode={aiMode}
            localAiReady={localAiReady}
            onToggleAI={handleToggleAI}
            onManageAI={handleManageAI}
          />
          {/* ★ v1.9.12: sem tecto de largura — em tela grande o conteúdo usa
              a largura toda (antes, maxWidth 1280px centrado deixava o
              conteúdo estreito e a página rolava sem necessidade; as grelhas
              já são auto-fill, por isso espalham-se sozinhas). */}
          <div style={{ flex: 1, overflow: "auto", padding: "24px", width: "100%" }}>
            {/* Update notification */}
            {updateAvailable && (
              <div style={{
                background: "linear-gradient(135deg, rgba(63,185,80,0.15), rgba(93,222,218,0.1))",
                border: "1px solid rgba(63,185,80,0.3)",
                borderRadius: "14px", padding: "14px 20px", marginBottom: "24px",
                display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap",
              }}>
                <div>
                  <span style={{ color: "#3fb950", fontWeight: 700, fontSize: "14px" }}>🔄 Atualização disponível!</span>
                  <span style={{ color: "var(--text-muted)", fontSize: "13px", marginLeft: "8px" }}>v{updateAvailable}</span>
                </div>
                <button onClick={downloadUpdate} disabled={installingUpdate} style={{ ...btnStyle, background: "rgba(63,185,80,0.2)", borderColor: "rgba(63,185,80,0.4)", color: "#3fb950", opacity: installingUpdate ? 0.75 : 1 }}>
                  {installingUpdate
                    ? (updateProgress !== null && updateProgress < 100 ? `⬇ A descarregar… ${updateProgress}%` : "⬇ A instalar…")
                    : "⬇ Baixar e instalar"}
                </button>
              </div>
            )}

            {/* ★ v1.9.11: aviso visível quando o padrão llama não arrancou e o app caiu p/ a nuvem. */}
            {aiFallbackNotice && (
              <div style={{
                background: "rgba(255,170,0,0.12)",
                border: "1px solid rgba(255,170,0,0.4)",
                borderRadius: "14px", padding: "14px 20px", marginBottom: "24px",
                display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap",
              }}>
                <span style={{ color: "#ffb020", fontWeight: 600, fontSize: "13px" }}>⚠️ {aiFallbackNotice}</span>
                <button onClick={() => setAiFallbackNotice(null)} style={{ ...btnStyle, background: "transparent", borderColor: "rgba(255,170,0,0.4)", color: "#ffb020" }}>
                  ✕ Fechar
                </button>
              </div>
            )}

            {/* ★ v1.9.16: progresso da preparação automática da IA local. */}
            {llamaSetupMsg && (
              <div style={{
                background: "rgba(88,166,255,0.10)",
                border: "1px solid rgba(88,166,255,0.35)",
                borderRadius: "14px", padding: "14px 20px", marginBottom: "24px",
                display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap",
              }}>
                <span style={{ color: "#58a6ff", fontWeight: 600, fontSize: "13px" }}>🐩 {llamaSetupMsg}</span>
              </div>
            )}

            {/* ── Hero / Welcome ── */}
            <div style={{
              background: "linear-gradient(135deg, rgba(255,139,159,0.12), rgba(192,38,211,0.08))",
              border: "1px solid rgba(255,139,159,0.2)",
              borderRadius: "18px",
              padding: "28px 32px",
              marginBottom: "28px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "20px",
              flexWrap: "wrap",
            }}>
              <div>
                <div style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "4px", display: "flex", alignItems: "center", gap: "4px" }}>
                  <img src="/meggy.png" alt="Meggy" style={{ width: "20px", height: "20px", borderRadius: "4px" }} />
                  Meggy Desktop · v{appVersion}
                </div>
                <h1 style={{ fontSize: "28px", fontWeight: 800, color: "var(--text)", margin: 0, marginBottom: "6px" }}>
                  {greeting}! 👋
                </h1>
                <p style={{ fontSize: "14px", color: "var(--text-muted)", margin: 0, maxWidth: "480px", lineHeight: 1.5 }}>
                  Continue de onde parou ou explore novos cursos. Tudo offline, rápido e no seu ritmo.
                </p>
              </div>
              <img src="/meggy.png" alt="Meggy" style={{ width: "80px", height: "80px", borderRadius: "16px", flexShrink: 0 }} />
            </div>

            {/* ── Continue Assistindo — última aula de CADA curso/drive ── */}
            {continuePerCourse.length > 0 && (
              <div style={{ marginBottom: "32px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
                  <span style={{ fontSize: "20px" }}>▶</span>
                  <h2 style={{ color: "var(--text)", fontSize: "18px", fontWeight: 700, margin: 0 }}>Continue assistindo</h2>
                  <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>{continuePerCourse.length} {continuePerCourse.length === 1 ? "curso" : "cursos"}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "14px" }}>
                  {continuePerCourse.map((h, i) => {
                    const name = lessonThemeName(h);
                    const link = h.link || "";
                    const path = h.path || "";
                    const resumePos = resumeSeconds(resume[path] ?? resume[link]);
                    const dur = durations[path] ?? durations[link] ?? 0;
                    const resumeStr = resumePos > 60 ? `${Math.floor(resumePos / 60)}:${String(Math.floor(resumePos % 60)).padStart(2, "0")}` : "";
                    const isWatched = isWatchedValue(watched[path] ?? watched[link]);
                    const { driveName, courseName } = parsePath(h.path);
                    // ★ v1.9.10: % REAL (posição/duração); sem duração conhecida,
                    // mostra "Em andamento" sem % — nunca mais o 45% fixo.
                    const progressPct = isWatched ? 100 : (resumePos > 0 && dur > 0 ? Math.min(100, Math.round((resumePos / dur) * 100)) : 0);
                    const progressColor = isWatched ? "#3fb950" : resumePos > 0 ? "#ffd43b" : "#ff8b9f";
                    return (
                      <div
                        key={i}
                        onClick={async () => {
                          if (!h.path) return;
                          const pathParts = h.path.split("/").filter(Boolean);
                          if (pathParts.length < 2) return;
                          const driveIdx = parseInt(pathParts[0].replace(":", "")) || 0;
                          const drive = drives.find((d) => d.index === driveIdx);
                          if (!drive) return;
                          const folderPath = "/" + pathParts.slice(0, -1).join("/") + "/";
                          const fileItem: FileItem = {
                            name: h.name || (name + ".mp4"),
                            mime_type: "video/mp4",
                            id: h.link || "",
                            link: h.link || null,
                            size: 0,
                          };
                          // ★ v1.9.10: pasta movida/renomeada → toca direto pelo
                          // link guardado (o ficheiro continua a existir).
                          try {
                            const items = await listFolder(driveIdx, folderPath);
                            const found = items.some((f) => f.name === h.name || (f.link && h.link && f.link === h.link));
                            if (!found && h.link) {
                              setCurrentDrive(drive);
                              setCurrentPath(folderPath);
                              setFiles([fileItem]);
                              setView("browse");
                              setTimeout(() => openPlayer(fileItem), 500);
                              return;
                            }
                          } catch (_) { /* cai no caminho normal */ }
                          setCurrentDrive(drive);
                          setCurrentPath(folderPath);
                          setView("browse");
                          await loadFolder(drive, folderPath);
                          setTimeout(() => {
                            openPlayer(fileItem);
                          }, 500);
                        }}
                        style={{
                          background: "var(--surface)", borderRadius: "14px", padding: "16px",
                          cursor: "pointer", transition: "all 0.2s",
                          border: "1px solid rgba(255,255,255,0.08)",
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(255,139,159,0.4)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; e.currentTarget.style.transform = "translateY(0)"; }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "10px" }}>
                          <div style={{
                            width: "42px", height: "42px", borderRadius: "10px", flexShrink: 0,
                            background: isWatched ? "rgba(63,185,80,0.15)" : "linear-gradient(135deg, rgba(255,139,159,0.18), rgba(192,38,211,0.12))",
                            display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px",
                          }}>{isWatched ? "✓" : "🎬"}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ color: "var(--text)", fontWeight: 600, fontSize: "14px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</div>
                            <div style={{ color: "var(--text-muted)", fontSize: "11px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {driveName}{courseName ? " · " + courseName : ""}
                            </div>
                          </div>
                        </div>
                        {/* Progress bar */}
                        <div style={{ height: "4px", background: "rgba(255,255,255,0.08)", borderRadius: "2px", overflow: "hidden", marginBottom: "6px" }}>
                          <div style={{ height: "100%", width: `${progressPct}%`, background: progressColor, borderRadius: "2px", transition: "width 0.3s" }} />
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--text-muted)" }}>
                          <span>{resumeStr ? `⏱ ${resumeStr}` : (resumePos > 0 ? "Em andamento" : "Não iniciado")}</span>
                          <span>{isWatched ? "✓ Assistido" : progressPct > 0 ? `${progressPct}%` : resumePos > 0 ? "Em andamento" : "Não iniciado"}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── Navigation cards grid (staging-style) ── */}
            <div style={{ marginBottom: "32px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
                <span style={{ fontSize: "20px" }}>🧭</span>
                <h2 style={{ color: "var(--text)", fontSize: "18px", fontWeight: 700, margin: 0 }}>Navegação</h2>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "14px" }}>
                {[
                  { icon: "☁️", title: "Explorar Drives", desc: "Navegue por todos os drives disponíveis", action: () => setView("drives"), color: "rgba(93,222,218,0.12)" },
                  // ★ v1.9.11: cara verdadeira da Meggy no lugar do 🤖 (meggy-fab-dark.webp — o app é tema escuro).
                  { icon: <img src="/meggy-fab-dark.webp" alt="Meggy" style={{ width: "32px", height: "32px", borderRadius: "50%" }} />, title: "Meggy AI", desc: aiMode === "local" ? "WebLLM ativo (offline)" : aiMode === "llama" ? "llama.cpp ativo (CPU/GPU)" : "IA da Nuvem ativa", action: () => setShowMeggyChat(true), color: "rgba(255,139,159,0.12)" },
                  { icon: "📊", title: "Estatísticas", desc: `${watchedCount} aulas assistidas`, action: () => {}, color: "rgba(63,185,80,0.12)" },
                  // ★ v1.9.12: tile Simulados no lugar do "Apps Meggy" (ordem
                  // do Elton 20:38) — o tile antigo só fazia scroll p/ a
                  // secção de links do GitHub, que também saiu.
                  { icon: "📝", title: "Simulados", desc: "Questões do banco por matéria e assunto", action: () => setView("simulado"), color: "rgba(93,222,218,0.12)" },
                  { icon: "📅", title: "Plano de Estudos", desc: "A Meggy gera o plano a partir do edital", action: () => setView("planos"), color: "rgba(255,196,0,0.12)" },
                ].map((card, i) => (
                  <div
                    key={i}
                    onClick={card.action}
                    style={{
                      background: "var(--surface)", borderRadius: "14px", padding: "20px",
                      cursor: "pointer", transition: "all 0.2s",
                      border: "1px solid rgba(255,255,255,0.08)",
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(255,139,159,0.4)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; e.currentTarget.style.transform = "translateY(0)"; }}
                  >
                    <div style={{ width: "48px", height: "48px", borderRadius: "12px", background: card.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "24px", marginBottom: "12px" }}>
                      {card.icon}
                    </div>
                    <div style={{ color: "var(--text)", fontWeight: 700, fontSize: "15px", marginBottom: "4px" }}>{card.title}</div>
                    <div style={{ color: "var(--text-muted)", fontSize: "12px", lineHeight: 1.4 }}>{card.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Estatísticas (rich stat cards) ── */}
            <div style={{ marginBottom: "32px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
                <span style={{ fontSize: "20px" }}>📊</span>
                <h2 style={{ color: "var(--text)", fontSize: "18px", fontWeight: 700, margin: 0 }}>Estatísticas</h2>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "14px" }}>
                <div style={{ background: "var(--surface)", borderRadius: "14px", padding: "20px", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <div style={{ width: "44px", height: "44px", borderRadius: "10px", background: "rgba(63,185,80,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", marginBottom: "12px" }}>🎬</div>
                  <div style={{ color: "var(--text)", fontWeight: 800, fontSize: "24px" }}>{watchedCount}</div>
                  <div style={{ color: "var(--text-muted)", fontSize: "12px" }}>Aulas assistidas</div>
                </div>
                <div style={{ background: "var(--surface)", borderRadius: "14px", padding: "20px", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <div style={{ width: "44px", height: "44px", borderRadius: "10px", background: "rgba(93,222,218,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", marginBottom: "12px" }}>📚</div>
                  <div style={{ color: "var(--text)", fontWeight: 800, fontSize: "24px" }}>{drives.length}</div>
                  <div style={{ color: "var(--text-muted)", fontSize: "12px" }}>Drives disponíveis</div>
                </div>
                <div style={{ background: "var(--surface)", borderRadius: "14px", padding: "20px", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <div style={{ width: "44px", height: "44px", borderRadius: "10px", background: "rgba(255,139,159,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", marginBottom: "12px" }}>▶</div>
                  <div style={{ color: "var(--text)", fontWeight: 800, fontSize: "24px" }}>{history.length}</div>
                  <div style={{ color: "var(--text-muted)", fontSize: "12px" }}>No histórico</div>
                </div>
                <div
                  onClick={() => setView("drives")}
                  style={{ background: "linear-gradient(135deg, rgba(255,139,159,0.1), rgba(192,38,211,0.08))", borderRadius: "14px", padding: "20px", border: "1px solid rgba(255,139,159,0.2)", cursor: "pointer", transition: "all 0.2s" }}
                  onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.borderColor = "rgba(255,139,159,0.5)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.borderColor = "rgba(255,139,159,0.2)"; }}
                >
                  <div style={{ width: "44px", height: "44px", borderRadius: "10px", background: "rgba(255,139,159,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", marginBottom: "12px" }}>🚀</div>
                  <div style={{ color: "var(--pink)", fontWeight: 800, fontSize: "18px" }}>Explorar</div>
                  <div style={{ color: "var(--text-muted)", fontSize: "12px" }}>Começar agora</div>
                </div>
              </div>
            </div>

            {/* ★ v1.9.12: secção "Apps Meggy" removida (ordem do Elton 20:41) —
                era a redundância que o tile antigo apontava; o link GitHub
                do rodapé fica. */}

            {/* Footer version */}
            <div style={{ textAlign: "center", padding: "20px 0", color: "var(--text-muted)", fontSize: "12px", borderTop: "1px solid rgba(255,255,255,0.06)", marginTop: "12px" }}>
              <img src="/meggy.png" alt="Meggy" style={{ width: "16px", height: "16px", borderRadius: "3px", verticalAlign: "middle" }} /> Meggy Desktop v{appVersion} · <a href="https://github.com/esaaraujo-lab/gdi_server" target="_blank" rel="noreferrer" style={{ color: "var(--text-muted)" }}>GitHub</a>
            </div>
          </div>
        </div>
        {showAIPopup && (
          <AIInstallPopup
            onClose={handleClosePopup}
            onChooseLocal={handleChooseLocal}
            onChooseCloud={handleChooseCloud}
            onOpenLlama={handleOpenLlamaFromPopup}
          activeMode={aiMode}
          />
        )}
        {showLlamaManager && (
          <LlamaManager
            onClose={() => setShowLlamaManager(false)}
            onReady={handleChooseLlama}
          />
        )}
        {showMeggyChat && (
          <MeggyChat
            onClose={() => setShowMeggyChat(false)}
            aiMode={aiMode}
            localAiReady={localAiReady}
          />
        )}
        {/* ★ v1.9.11: FAB da Meggy (ordem do Elton 20:35) — botão flutuante 62px,
            canto inferior direito, mesma arte do candidato (meggy-fab-dark.webp —
            o app é tema escuro; a variante clara fica empacotada p/ um futuro
            tema claro). Abre o MeggyChat DO APP; esconde-se enquanto o chat
            está aberto (o chat é o drawer fixo de z 10001; o FAB fica em 10000).
            Só na vista inicial — não há FAB no login (outra página) nem no
            player (outra vista). O cartão "Meggy AI" fica como está. */}
        {!showMeggyChat && (
          <button
            type="button"
            title="Falar com a Meggy"
            aria-label="Falar com a Meggy"
            onClick={() => setShowMeggyChat(true)}
            style={{
              position: "fixed", right: "18px", bottom: "18px",
              width: "62px", height: "62px", borderRadius: "50%",
              border: "none", padding: 0, background: "none",
              cursor: "pointer", zIndex: 10000,
              boxShadow: "0 6px 20px rgba(0,0,0,0.35)", overflow: "hidden",
            }}
          >
            <img src="/meggy-fab-dark.webp" alt="Meggy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </button>
        )}
      </>
    );
  }

  // ─── Drives view (root) ───
  return (
    <>
      <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
        <Header
          onBack={null}
          onHome={backToHome}
          onLogout={logout}
          breadcrumb={null}
          aiMode={aiMode}
          localAiReady={localAiReady}
          onToggleAI={handleToggleAI}
          onManageAI={handleManageAI}
        />
        <div style={{ flex: 1, overflow: "auto", padding: "20px" }}>
          <h2 style={{ color: "var(--text)", fontSize: "20px", marginBottom: "20px" }}>☁️ Drives disponíveis</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "16px" }}>
            {drives.map((drive) => (
              <DriveCard key={drive.index} drive={drive} onClick={() => openDrive(drive)} />
            ))}
          </div>
        </div>
      </div>
      {showAIPopup && (
        <AIInstallPopup
          onClose={handleClosePopup}
          onChooseLocal={handleChooseLocal}
          onChooseCloud={handleChooseCloud}
          onOpenLlama={handleOpenLlamaFromPopup}
          activeMode={aiMode}
        />
      )}
      {showLlamaManager && (
        <LlamaManager
          onClose={() => setShowLlamaManager(false)}
          onReady={handleChooseLlama}
        />
      )}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════
// PlayerView — 2-column inline player (video | materials)
// ═══════════════════════════════════════════════════════════════
function PlayerView({
  drive, folderPath, playlist, initialIndex, desiredIndex, playerVideoId, onBack, onLogout, onNavigateBreadcrumb, onHome,
  aiMode, localAiReady, onToggleAI, onManageAI, onLoadInterfolder,
  downloads, onStartDownload, onCheckDownloaded,
}: {
  drive: Drive;
  folderPath: string;
  playlist: FileItem[];
  initialIndex: number;
  desiredIndex: number;
  playerVideoId: string;
  onBack: () => void;
  onLogout: () => void;
  onNavigateBreadcrumb: (i: number) => void;
  onHome: () => void;
  aiMode: "local" | "cloud" | "llama";
  localAiReady: boolean;
  onToggleAI: () => void;
  onManageAI: () => void;
  onLoadInterfolder: (currentFile: FileItem) => Promise<void>;
  // ★ v1.9.11: downloads offline (o estado vive no Home, desce por props).
  downloads: Record<string, DownloadState>;
  onStartDownload: (url: string, lessonPath: string, fileName: string) => Promise<void>;
  onCheckDownloaded: (lessonPath: string) => Promise<{ downloaded: boolean; path: string | null; size: number }>;
}) {
  // ★ v1.7.0: Derived state via REF — only reacts to PROP changes, not manual switchTo.
  // The v1.6.9 version used state (prevDesiredIndex) which switchTo also updated,
  // causing the prop check to override manual switches on the next render.
  // Now: lastPropDesiredRef only updates when the PROP desiredIndex changes (interfolder load),
  // so switchTo's setIdx() is never overridden.
  const [idx, setIdx] = useState(initialIndex);
  const lastPropDesiredRef = useRef<number>(desiredIndex);
  if (desiredIndex !== lastPropDesiredRef.current) {
    lastPropDesiredRef.current = desiredIndex;
    if (desiredIndex >= 0 && desiredIndex < playlist.length) {
      setIdx(desiredIndex);
    }
  }
  const [mode, setMode] = useState<"split" | "fv" | "fm">("split");
  const [materials, setMaterials] = useState<FileItem[]>([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<{ kind: "file" | "isa"; id: string }>({ kind: "file", id: "0" });
  const [isaCache, setIsaCache] = useState<Record<string, unknown> | null>(null);
  const [isaLoadingMsg, setIsaLoadingMsg] = useState<string | null>(null);
  const [watchedSet, setWatchedSet] = useState<Set<string>>(new Set()); // ★ v1.5.5: watched videos
  const [isaError, setIsaError] = useState<string | null>(null);
  // ★ v1.9.11: aviso de falhanço PARCIAL — não esconde o conteúdo bom, ao
  // contrário do isaError (o ISAPanel mostra o erro em vez do conteúdo).
  const [isaWarning, setIsaWarning] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [notesList, setNotesList] = useState<{ time: string; text: string }[]>([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [interfolderLoading, setInterfolderLoading] = useState(false);
  const [currentFolderPath, setCurrentFolderPath] = useState(folderPath);
  const [materialContent, setMaterialContent] = useState<Record<number, string>>({});
  const [aiSource, setAiSource] = useState<"local" | "cloud" | "llama" | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // ★ v1.9.10: duração da aula atual (p/ a % real do Continuar).
  const durationRef = useRef<number>(0);
  const isaGenRef = useRef<string>("");
  // ★ v1.6.9: Race-condition guard for loadMaterials — only the latest call's result is applied
  const loadMaterialsReqIdRef = useRef<number>(0);

  const currentFile = playlist[idx];
  // ★ v1.9.20: materiais visíveis — de transcrições, só a DESTA aula (lib/transc).
  const visibleMaterials = ownTranscOnly(materials, currentFile?.name || "");
  const videoSrc = currentFile?.link ? `${BASE_URL}${currentFile.link}` : "";
  // ★ v1.9.11: fonte local — ao abrir o player, download_status decide:
  // com ficheiro baixado, o <video> usa convertFileSrc(path) e o mpv o
  // caminho bruto; sem ficheiro, o caminho remoto actual fica intacto.
  // O media só monta depois do check (localChecked) para não tocar o
  // remoto e trocar a meio. O videoSrc (remoto) NÃO muda — é ele que
  // alimenta o histórico, as notas e o watchdog, como sempre.
  const [localPath, setLocalPath] = useState<string | null>(null);
  const [localChecked, setLocalChecked] = useState(false);
  useEffect(() => {
    let alive = true;
    setLocalChecked(false);
    setLocalPath(null);
    if (!currentFile) { setLocalChecked(true); return; }
    const lp = lessonPathOf(currentFile, currentFolderPath);
    onCheckDownloaded(lp).then((st) => {
      if (!alive) return;
      if (st.downloaded && st.path) setLocalPath(st.path);
      setLocalChecked(true);
    });
    return () => { alive = false; };
  }, [currentFile, currentFolderPath]);
  const playSrc = localPath ? convertFileSrc(localPath) : videoSrc;
  const playUrl = localPath ?? videoSrc;
  const isAudio = currentFile
    ? (currentFile.mime_type.startsWith("audio/") || currentFile.name.endsWith(".mp3") || currentFile.name.endsWith(".m4a"))
    : false;

  // ★ Leitor alternativo (mpv, sidecar): o <video> do WebView/Chromium não
  // lê AVI (DivX/Xvid + MP3/AC3) e falha também em MP4/MKV com codecs fora
  // do standard (áudio AC3, HEVC, …). O motor alternativo SÓ entra por
  // extensão legada (.avi/.divx) ou por erro REAL do <video> (onError) —
  // tudo o que hoje reproduz fica exactamente no caminho actual.
  const isLegacyVideo = !!currentFile && /\.(avi|divx)$/i.test(currentFile.name || "");
  const [nativeFailed, setNativeFailed] = useState(false);
  const [altStatus, setAltStatus] = useState<{ timePos: number; duration: number; paused: boolean; eof: boolean } | null>(null);
  // ★ v1.9.21: o arranque do mpv falhava em silêncio — o mpv_start rejeitava
  // e o efeito só fazia console.error; o interstitial ficava preso em
  // "A abrir…" para sempre. altError guarda a mensagem real; altRetry
  // re-dispara o efeito; altDisabled (por ficheiro) devolve o <video>.
  const [altError, setAltError] = useState<string | null>(null);
  const [altRetry, setAltRetry] = useState(0);
  const [altDisabled, setAltDisabled] = useState(false);
  // ★ v1.9.22: no macOS o <video> do WKWebView (AVFoundation) lê TS e os
  // restantes formatos — o leitor avançado (mpv) não é preciso e o IPC
  // dele falha no Mac (timeout a ligar ao IPC do mpv, 2026-12-08).
  // Ordem do Elton 2026-12-08: no Mac só o webplayer. O mpv fica só
  // para Windows/Linux (o Chromium/WebView2 não lê TS).
  const useAltPlayer = desktopPlatform() !== "macos" && !isAudio && !altDisabled && (isLegacyVideo || nativeFailed);
  const useAltRef = useRef(false);
  useAltRef.current = useAltPlayer;

  // ─── Load materials ───
  const loadMaterials = useCallback(async () => {
    if (!currentFolderPath) return;
    // ★ v1.6.9: Assign a unique ID to this call; only apply results if still the latest
    const myReqId = ++loadMaterialsReqIdRef.current;
    setMaterialsLoading(true);
    setMaterials([]);
    setActiveTab({ kind: "file", id: "0" });
    setMaterialContent({});
    try {
      const here = await invoke<FileItem[]>("list_folder", {
        driveIndex: drive.index,
        path: currentFolderPath,
      });
      // ★ Race guard: if a newer loadMaterials call started, discard our results
      if (myReqId !== loadMaterialsReqIdRef.current) return;
      const isMaterial = (x: FileItem) => {
        const ext = (x.name.split(".").pop() || "").toLowerCase();
        const mt = (x.mime_type || "").toLowerCase();
        return ext === "pdf" || mt.includes("pdf") || ext === "md" ||
          mt.includes("markdown") || ext === "txt" || mt === "text/plain" ||
          ext === "html" || mt.includes("html");
      };
      let found = here.filter(isMaterial);
      // ★ v1.7.1: ALWAYS search subfolders (not just when found is empty).
      // The old code only searched subfolders if the current folder had NO materials.
      // But many courses have PDFs in BOTH the current folder AND a "material" subfolder.
      // Now: always collect from subfolders too, then dedup.
      const subs = here.filter(x => x.mime_type === "application/vnd.google-apps.folder").slice(0, 20);
      for (const sf of subs) {
        const subPath = currentFolderPath + encodeURIComponent(sf.name) + "/";
        try {
          const subFiles = await invoke<FileItem[]>("list_folder", { driveIndex: drive.index, path: subPath });
          if (myReqId !== loadMaterialsReqIdRef.current) return; // race guard
          const subMats = subFiles.filter(isMaterial);
          if (subMats.length) {
            // Tag with subfolder name for context
            subMats.forEach(m => { (m as FileItem & { folder?: string }).folder = sf.name; });
            found = found.concat(subMats);
          }
        } catch (_) { /* skip */ }
      }
      // ★ v1.7.1: If still nothing found, search parent folder (fallback)
      if (!found.length) {
        const parts = currentFolderPath.split("/").filter(Boolean);
        const parentPath = "/" + parts.slice(0, -1).join("/") + "/";
        if (parentPath !== "/" && parentPath !== currentFolderPath) {
          try {
            const parentFiles = await invoke<FileItem[]>("list_folder", { driveIndex: drive.index, path: parentPath });
            if (myReqId !== loadMaterialsReqIdRef.current) return; // race guard
            found = parentFiles.filter(isMaterial);
          } catch (_) { /* skip */ }
        }
      }
      // ★ v1.7.1: Dedup by link (same PDF might appear in folder + subfolder listing)
      const seenLinks = new Set<string>();
      found = found.filter(f => {
        const key = f.link || f.id || f.name;
        if (seenLinks.has(key)) return false;
        seenLinks.add(key);
        return true;
      });
      if (myReqId !== loadMaterialsReqIdRef.current) return; // final race guard
      setMaterials(found.slice(0, 12));
    } catch (e) {
      console.error("loadMaterials", e);
      if (myReqId === loadMaterialsReqIdRef.current) setMaterials([]);
    }
    if (myReqId === loadMaterialsReqIdRef.current) setMaterialsLoading(false);
  }, [drive.index, currentFolderPath]);

  useEffect(() => { loadMaterials(); }, [loadMaterials]);

  // ★ v1.6.9: idx sync is now handled by derived state pattern (above, during render).
  // No more useEffect([desiredIndex]) — that fired AFTER commit and caused video restart.

  // ★ v1.9.10: 401 = sessão expirada → login (uma vez por sessão).
  async function handleSessionExpired() {
    if (sessionExpiredHandled) return;
    sessionExpiredHandled = true;
    console.warn("[session] expirada — voltar p/ o login");
    try { await invoke("logout"); } catch (_) { /* ignore */ }
    onLogout();
  }

  // ★ v1.5.5: Load watched state from server on mount
  // ★ v1.9.10: as chaves do watched são caminhos desde a migração — o
  // conjunto local precisa dos LINKS tbm (a playlist marca por link).
  useEffect(() => {
    getUserState().then((state) => {
      const s = (state as Record<string, unknown>) || {};
      const watched = (s.watched as Record<string, unknown>) || {};
      const history = (s.history as HistoryEntry[]) || [];
      const ids = new Set<string>(Object.keys(watched));
      for (const h of history) if (h.path && h.link && ids.has(h.path)) ids.add(h.link);
      setWatchedSet(ids);
    }).catch((e) => { if (isAuthError(e)) handleSessionExpired(); });
  }, []);

  // ★ v1.9.5: Save user state with CLIENT-SIDE MERGE — reads existing state, merges, sends full
  async function saveUserStateMerged(patch: Record<string, unknown>) {
    try {
      const existing = await getUserState();
      console.log("[saveUserStateMerged] existing keys:", Object.keys(existing || {}));
      const merged = { ...((existing as Record<string, unknown>) || {}) };
      for (const key in patch) {
        const val = patch[key];
        if (val !== null && typeof val === "object" && !Array.isArray(val) &&
            merged[key] && typeof merged[key] === "object" && !Array.isArray(merged[key])) {
          (merged[key] as Record<string, unknown>) = {
            ...(merged[key] as Record<string, unknown>),
            ...val,
          };
        } else {
          merged[key] = val;
        }
      }
      console.log("[saveUserStateMerged] merged keys:", Object.keys(merged));
      await saveUserState(merged);
    } catch (e) {
      if (isAuthError(e)) { handleSessionExpired(); return; }
      console.error("[saveUserStateMerged] ERROR:", e);
    }
  }

  // ★ v1.5.5: Mark video as watched when played >50% or on ended
  // ★ v1.9.10: grava por CAMINHO (não por link) — ver lessonPathOf.
  function markWatched() {
    if (!currentFile) return;
    const link = currentFile.link || "";
    const path = lessonPathOf(currentFile, currentFolderPath);
    if (!link || !path || watchedSet.has(link)) return;
    const newSet = new Set(watchedSet);
    newSet.add(link);
    setWatchedSet(newSet);
    // ★ v1.9.5: Use merged save to preserve history & resume
    saveUserStateMerged({ watched: { [path]: true } }).catch(() => { /* ignore */ });
  }

  // ★ v1.9.0: Save resume position to server (throttled — every 10s)
  // ★ v1.9.10: grava por CAMINHO + a duração (p/ a % real do Continuar).
  const lastResumeSaveRef = useRef<number>(0);
  function saveResumePosition(position: number) {
    if (!currentFile || !currentFile.link) return;
    const now = Date.now();
    // Throttle: only save every 10 seconds
    if (now - lastResumeSaveRef.current < 10000) return;
    lastResumeSaveRef.current = now;
    const path = lessonPathOf(currentFile, currentFolderPath);
    if (!path) return;
    const patch: Record<string, unknown> = { resume: { [path]: Math.floor(position) } };
    const dur = durationRef.current;
    if (dur > 0) patch.durations = { [path]: Math.floor(dur) };
    // ★ v1.9.5: Use merged save to preserve history & watched
    saveUserStateMerged(patch).catch(() => { /* ignore */ });
  }

  // ★ v1.6.9: Save lesson to history (last 24) when video changes — for "Continue Assistindo"
  useEffect(() => {
    if (!currentFile || !videoSrc) return;
    const folder = (currentFile as FileItem & { folder?: string }).folder;
    const pathParts = currentFolderPath.split("/").filter(Boolean);
    const fullPath = "/" + pathParts.join("/") + "/" + currentFile.name;
    // ★ v1.9.5: Use merged save to preserve resume & watched
    getUserState().then((state) => {
      const s = (state as Record<string, unknown>) || {};
      const history = (s.history as HistoryEntry[]) || [];
      // Don't add if it's already the most recent
      if (history.length > 0 && history[history.length - 1]?.link === currentFile.link) return;
      // ★ v1.9.10: `at` estável por entrada — o servidor dedup eventos por
      // (path, at); sem ele, cada reenvio do array criava eventos duplicados.
      const entry = { name: currentFile.name, path: fullPath, link: currentFile.link || "", at: Date.now() };
      const newHistory = [...history, entry].slice(-24); // ★ v1.9.11: keep last 24 (was 8) — o Continue mostra até 12 cursos
      saveUserStateMerged({ history: newHistory }).catch(() => { /* ignore */ });
    }).catch(() => { /* ignore */ });
  }, [videoSrc]);

  // Reset ISA state + active tab on video change
  useEffect(() => {
    setIsaCache(null);
    setIsaError(null);
    setIsaLoadingMsg(null);
    setAiSource(null);
    setNativeFailed(false);
    setAltStatus(null);
    setAltError(null);
    setAltDisabled(false);
    isaGenRef.current = videoSrc;

    // ★ v1.5.4: Update currentFolderPath when video changes (interfolder playlists)
    if (currentFile) {
      // Check if the video has a "folder" property (set by interfolder)
      const folderName = (currentFile as FileItem & { folder?: string }).folder;
      if (folderName) {
        // Video is from a different folder — build the path
        const parts = folderPath.split("/").filter(Boolean);
        const parentPath = "/" + parts.slice(0, -1).join("/") + "/";
        const newFolderPath = parentPath + encodeURIComponent(folderName) + "/";
        if (newFolderPath !== currentFolderPath) {
          setCurrentFolderPath(newFolderPath);
        }
      } else {
        // Video is from the original folder
        if (folderPath !== currentFolderPath) {
          setCurrentFolderPath(folderPath);
        }
      }
    }
  }, [videoSrc]);

  // ★ PlayerFix Fase 2: sniff do contentor — ficheiros ".mp4" que são
  // MPEG-TS disfarçados (aulas de História/Vestibulares) nunca tocam
  // no <video>; sem esperar 30 s pelo watchdog, o resultado "ts"
  // marca nativeFailed e o leitor avançado assume em ~1 s. Corre em
  // paralelo com a montagem normal: ficheiros bons não atrasam nada.
  useEffect(() => {
    if (!currentFile || isAudio || isLegacyVideo || !localChecked) return;
    let alive = true;
    invoke<string>("sniff_container", { url: playUrl })
      .then((kind) => {
        if (alive && kind === "ts") setNativeFailed(true);
      })
      .catch(() => { /* sem sniff, o watchdog decide como hoje */ });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoSrc, localChecked, localPath]);

  // ★ Motor alternativo (mpv): arranca com a posição guardada e faz poll
  // do progresso (2s), gravando pelas MESMAS rotas do <video> —
  // saveResumePosition (throttle 10s → /userstate) e markWatched (>50% /
  // fim). Ao trocar de aula ou sair do player, o cleanup pára o mpv.
  useEffect(() => {
    if (!useAltPlayer || !videoSrc || !currentFile?.link || !localChecked) return;
    let cancelled = false;
    let timer: number | undefined;
    let startupTimer: number | undefined;
    let everRunning = false;
    (async () => {
      // ★ v1.9.22: a posição guardada NÃO pode bloquear o arranque do mpv —
      // o GET /userstate tem 30 s de timeout e nenhum retry, e o watchdog
      // de 15 s só começa DEPOIS do mpv_start. Corrida de 5 s: se a posição
      // chegar a tempo, arranca nela; senão arranca do início e, se a
      // posição chegar atrasada (até 15 s depois do arranque), faz seek
      // para ela. O fetch tem 1 retry, também com timeout curto.
      const readStart = (state: unknown) => {
        const resume = ((state as Record<string, unknown>)?.resume as Record<string, unknown>) || {};
        // ★ v1.9.16: mesma leitura dos cartões e do <video> — por CAMINHO
        // primeiro (é a chave que a app e o site gravam) e normalizada
        // (o site grava {t}; sem isto o mpv arrancava do zero ou falhava
        // ao receber o objecto onde esperava um número).
        const s = resumeSeconds(resume[lessonPathOf(currentFile, currentFolderPath)] ?? resume[currentFile.link!]);
        return s > 5 ? s : 0;
      };
      const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> =>
        Promise.race([p, new Promise<T>((_, rej) => window.setTimeout(() => rej(new Error("timeout")), ms))]);
      const fetchStart = async (): Promise<number> => {
        try { return readStart(await withTimeout(getUserState(), 5000)); }
        catch (_) {
          try { return readStart(await withTimeout(getUserState(), 5000)); }
          catch (_) { return 0; }
        }
      };
      const startedAt = Date.now();
      const startPromise = fetchStart();
      let start = 0;
      try { start = await withTimeout(startPromise, 5000); }
      catch (_) { /* posição lenta — arranca do início; o seek tardio trata dela */ }
      if (cancelled) return;
      try {
        // ★ v1.9.11: com ficheiro baixado, o mpv toca o caminho local bruto.
        await invoke("mpv_start", { url: playUrl, startSecs: start, speed: 1.0, title: currentFile.name });
      } catch (e) {
        // ★ v1.9.21: antes o erro morria aqui (console.error + return) e o
        // interstitial ficava em "A abrir…" para sempre. Agora o erro é
        // visível e o utilizador pode tentar de novo ou voltar ao <video>.
        if (!cancelled) setAltError(`O leitor avançado não arrancou: ${e instanceof Error ? e.message : String(e)}`);
        return;
      }
      if (cancelled) {
        invoke("mpv_stop").catch(() => {});
        return;
      }
      // ★ v1.9.22: arranque sem posição + posição atrasada — faz seek se ela
      // chegar pouco depois do arranque (nunca depois de 15 s, para não
      // saltar por cima do que o aluno já viu).
      if (start === 0) {
        startPromise.then((late) => {
          if (cancelled || late <= 5) return;
          if (Date.now() - startedAt > 15000) return;
          invoke("mpv_command", { args: ["seek", late, "absolute"] }).catch(() => {});
        });
      }
      // ★ v1.9.21: o mpv_start resolver não prova que o leitor abriu — o
      // arranque pode falhar depois (URL 404, IPC sem resposta) sem o
      // mpv_status alguma vez reportar running=true. 15 s: o IPC interno
      // já tolera 5 s (mpv.rs ipc_connect) e um stream remoto de ~500 MB
      // precisa de folga para o mpv abrir e começar a reportar; passado
      // esse tempo sem sinal de vida, mostra-se o erro em vez de ficar
      // preso em "A abrir…".
      startupTimer = window.setTimeout(() => {
        if (cancelled || everRunning) return;
        if (timer) window.clearInterval(timer);
        setAltStatus(null);
        setAltError("O leitor avançado não arrancou em 15 s — o ficheiro pode estar temporariamente indisponível no servidor ou o leitor não respondeu. Tenta de novo ou volta ao leitor normal.");
      }, 15000);
      timer = window.setInterval(async () => {
        try {
          const st = await invoke<{ running: boolean; timePos: number | null; duration: number | null; paused: boolean; eof: boolean }>("mpv_status");
          if (cancelled) return;
          if (!st.running) {
            window.clearInterval(timer);
            if (startupTimer) window.clearTimeout(startupTimer);
            // ★ v1.9.21: se já esteve a correr, o mpv fechou/crashou — antes
            // ficava em silêncio com o último estado congelado. Se nunca
            // chegou a correr, o watchdog de 15 s é que decide.
            if (everRunning) {
              setAltStatus(null);
              setAltError("O leitor avançado fechou antes de terminar o vídeo.");
            }
            return;
          }
          everRunning = true;
          if (startupTimer) { window.clearTimeout(startupTimer); startupTimer = undefined; }
          const t = st.timePos || 0;
          const d = st.duration || 0;
          setAltStatus({ timePos: t, duration: d, paused: st.paused, eof: st.eof });
          setCurrentTime(t);
          if (d > 0 && t / d > 0.5) markWatched();
          saveResumePosition(t);
          if (st.eof) {
            window.clearInterval(timer);
            markWatched();
            invoke("mpv_stop").catch(() => {});
            if (idx < playlist.length - 1) switchTo(idx + 1);
          }
        } catch (_) { /* mpv a arrancar/fechar — o próximo poll decide */ }
      }, 2000);
    })();
    return () => {
      cancelled = true;
      if (timer) window.clearInterval(timer);
      if (startupTimer) window.clearTimeout(startupTimer);
      invoke("mpv_stop").catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useAltPlayer, videoSrc, localChecked, localPath, altRetry]);

  // Load notes from localStorage on video change

  // ★ v1.9.10 (AAC/moov no fim) — NATIVE_STALL_WATCHDOG: cão de guarda do
  // <video> nativo. Alguns MP4 (moov no fim do ficheiro, AAC fora do início)
  // fazem o Chromium ficar à espera dos metadados sem nunca disparar
  // onError — o ecrã fica preto/a carregar para sempre e o fallback p/ o
  // mpv nunca entra. Este efeito só observa: se o vídeo nativo não fizer
  // NENHUM progresso em 30 s (sem metadados) ou ficar 15 s com metadados
  // mas sem avançar um único frame, marca nativeFailed e o mpv assume — o
  // mesmo caminho do onError. Tudo o que hoje toca nunca chega aqui:
  // qualquer progresso (timeupdate/progress/canplay/playing) reinicia o
  // relógio. Só dispara com o vídeo a tentar tocar (pausado não conta).
  useEffect(() => {
    if (!videoSrc || isAudio || useAltPlayer) return;
    const v = videoRef.current;
    if (!v) return;
    const startedAt = Date.now();
    let lastAdvance = Date.now();
    let fired = false;
    const poke = () => { lastAdvance = Date.now(); };
    v.addEventListener("timeupdate", poke);
    v.addEventListener("progress", poke);
    v.addEventListener("canplay", poke);
    v.addEventListener("playing", poke);
    const timer = window.setInterval(() => {
      if (fired || v.ended) return;
      const now = Date.now();
      // Fase 1 — sem metadados: o moov nunca chegou (moov no fim + fetch da
      // cauda preso). 30 s é generoso: o moov tem KBs.
      if (v.readyState === 0 && now - startedAt > 30000) {
        fired = true;
        setNativeFailed(true);
        return;
      }
      // Fase 2 — metadados OK mas zero progresso com o vídeo a tocar.
      if (v.readyState >= 1 && !v.paused && v.currentTime === 0 && now - lastAdvance > 15000) {
        fired = true;
        setNativeFailed(true);
      }
    }, 2000);
    return () => {
      window.clearInterval(timer);
      v.removeEventListener("timeupdate", poke);
      v.removeEventListener("progress", poke);
      v.removeEventListener("canplay", poke);
      v.removeEventListener("playing", poke);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoSrc, useAltPlayer, localChecked]);

  useEffect(() => {
    if (!videoSrc) return;
    try {
      const saved = localStorage.getItem("meggy-notes-" + videoSrc);
      setNotes(saved || "");
    } catch (_) { /* ignore */ }
    setNotesList([]);
  }, [videoSrc]);

  // ─── ISA cache key (must update when video changes) ───
  const isaCacheKey = useMemo(() => {
    if (!currentFile) return "";
    // Use the current folder path + file name for the cache key
    let raw: string;
    try { raw = decodeURIComponent(currentFolderPath + currentFile.name); }
    catch (_) { raw = currentFolderPath + currentFile.name; }
    return encodeURI(raw);
  }, [currentFolderPath, currentFile]);

  function switchTo(newIdx: number) {
    if (newIdx < 0 || newIdx >= playlist.length) return;
    setIdx(newIdx);
    // ★ v1.7.0: No need to update any ref — lastPropDesiredRef only tracks the PROP,
    // so manual switches via setIdx are never overridden.
  }

  function saveNote() {
    if (!notes.trim()) return;
    try { localStorage.setItem("meggy-notes-" + videoSrc, notes); } catch (_) { /* ignore */ }
    setNotesList(prev => [...prev, { time: fmtTime(currentTime), text: notes.trim() }]);
    setNotes("");
  }

  function seekToTime() {
    const t = prompt("Ir para (segundos):", "0");
    if (!t) return;
    const num = parseFloat(t);
    if (isNaN(num)) return;
    // ★ Motor alternativo activo: o seek vai por IPC para o mpv.
    if (useAltRef.current) {
      invoke("mpv_command", { args: ["seek", num, "absolute"] }).catch(() => {});
      return;
    }
    const media = videoRef.current || audioRef.current;
    if (media) media.currentTime = num;
  }

  // Keyboard shortcuts
  useEffect(() => {
    const isTextField = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      if (!el || !el.tagName) return false;
      return ["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName) || el.isContentEditable;
    };
    const handler = (e: KeyboardEvent) => {
      if (isTextField(e.target)) return;
      // ★ Motor alternativo activo: as teclas vão por IPC para o mpv
      // (a janela do mpv também responde às suas próprias teclas; isto
      // cobre o caso de o foco estar na janela da app).
      if (useAltRef.current) {
        const cmd = (args: unknown[]) => { invoke("mpv_command", { args }).catch(() => {}); };
        switch (e.key) {
          case " ": e.preventDefault(); cmd(["cycle", "pause"]); break;
          case "ArrowRight": cmd(["seek", 10, "relative"]); break;
          case "ArrowLeft": cmd(["seek", -10, "relative"]); break;
          case "ArrowUp": e.preventDefault(); cmd(["add", "volume", 5]); break;
          case "ArrowDown": e.preventDefault(); cmd(["add", "volume", -5]); break;
          case "n": case "N": if (idx < playlist.length - 1) switchTo(idx + 1); break;
          case "p": case "P": if (idx > 0) switchTo(idx - 1); break;
        }
        return;
      }
      const media = videoRef.current || audioRef.current;
      if (!media) return;
      switch (e.key) {
        case " ": e.preventDefault(); media.paused ? media.play() : media.pause(); break;
        case "ArrowRight": media.currentTime = Math.min(media.duration || 0, media.currentTime + 10); break;
        case "ArrowLeft": media.currentTime = Math.max(0, media.currentTime - 10); break;
        case "ArrowUp": e.preventDefault(); media.volume = Math.min(1, media.volume + 0.1); break;
        case "ArrowDown": e.preventDefault(); media.volume = Math.max(0, media.volume - 0.1); break;
        case "n": case "N": if (idx < playlist.length - 1) switchTo(idx + 1); break;
        case "p": case "P": if (idx > 0) switchTo(idx - 1); break;
      }
    };
    // ★ Fix Space play/pause: os controlos nativos do <video controls> (e
    // qualquer botão focado) activam no KEYUP — sem cancelar o keyup, cada
    // Space alternava DUAS vezes (keydown nosso + keyup nativo) e o efeito
    // líquido era zero: a barra de espaço não pausava nem despausava.
    // Aqui só se cancela a activação do keyup; o toggle acontece uma única
    // vez, no keydown acima. Campos de texto ficam de fora (espaço escreve).
    const keyupHandler = (e: KeyboardEvent) => {
      if (e.key !== " ") return;
      if (isTextField(e.target)) return;
      // ★ Motor alternativo: sem <video>, um botão focado activaria no
      // keyup e duplicaria o toggle — cancela como no caminho nativo.
      if (useAltRef.current) {
        e.preventDefault();
        return;
      }
      const media = videoRef.current || audioRef.current;
      if (!media) return;
      e.preventDefault();
    };
    document.addEventListener("keydown", handler);
    document.addEventListener("keyup", keyupHandler);
    return () => {
      document.removeEventListener("keydown", handler);
      document.removeEventListener("keyup", keyupHandler);
    };
  }, [idx, playlist.length]);

  // ─── Show ISA panel (cache check + parallel generate) ───
  // ★ v1.9.10 (auditoria de rotas): o save de MD na pasta da aula via
  // POST /copy foi REMOVIDO — o /copy do worker só COPIA um arquivo do
  // Drive (form id+root_id, Drive files.copy); nunca criou .md a partir
  // de conteúdo, e cada save devolvia 400 em silêncio. O conteúdo gerado
  // continua guardado no cache ISA (/api/ai/cache) e nos partilhados (D1).
  // Follow-up: mandar `lesson` no POST /api/ai para o worker guardar o
  // .md em .gdi-resumos/ — exige decisão (muda a geração das pílulas).

  async function showISA(type: "summary" | "questions" | "mindmap" | "flashcards") {
    setActiveTab({ kind: "isa", id: type });
    setIsaError(null);
    setIsaWarning(null);

    // If already cached and this field exists, render directly
    if (isaCache && (isaCache[type] || (type === "flashcards" && isaCache.flashcards))) return;

    const myKey = videoSrc;
    isaGenRef.current = myKey;
    setIsaLoadingMsg("🐩 Meggy está lendo o material e criando conteúdo…\n⏱️ Tempo estimado: 30-60 segundos.");

    try {
      // ─── 1. Cache check (GET /api/ai/cache?key=...) ───
      let cached: Record<string, unknown> | null = null;
      try {
        const r = await aiCacheGet(isaCacheKey);
        if (r && r.cached) cached = r.cached as Record<string, unknown>;
      } catch (_) { /* cache miss */ }

      if (cached && (cached.summary || cached.mindmap || (cached.questions && (cached.questions as unknown[]).length))) {
        // Auto-create flashcards from cached questions
        const cachedQs = (cached.questions || []) as QuizQuestion[];
        if (cachedQs.length && !cached.flashcards) {
          cached.flashcards = cachedQs.map(q => {
            let back = "";
            if (q.type === "mc" && q.options) {
              back = String.fromCharCode(65 + q.correct) + ") " + (q.options[q.correct] || "");
            } else {
              back = (q.correct === 1) ? "Certo" : "Errado";
            }
            if (q.explanation) back += "\n\n💡 " + q.explanation;
            if (q.legalText) back += "\n\n⚖️ " + q.legalText;
            if (q.fundamentacao) back += "\n\n📚 " + q.fundamentacao;
            return { f: q.statement, b: back, type: q.type };
          });
        }
        if (isaGenRef.current !== myKey) return;
        setIsaCache(cached);
        setIsaLoadingMsg(null);
        return;
      }

      // ─── 2. Extract material: TRANSCRIÇÃO primeiro, PDF se não houver ───
      setIsaLoadingMsg("🔍 Procurando transcrição da aula…");
      let matContent = "";
      let matSource = "";
      try {
        const here = await invoke<FileItem[]>("list_folder", { driveIndex: drive.index, path: currentFolderPath });
        const isTransc = (f: FileItem) => {
          const ext = (f.name.split(".").pop() || "").toLowerCase();
          const lowName = f.name.toLowerCase();
          return lowName.includes("transcri") || ext === "txt" || ext === "md";
        };
        let searchFiles = here.filter(isTransc);
        // ★ v1.9.20: a geração lê só a transcrição DESTA aula.
        searchFiles = ownTranscOnly(searchFiles, currentFile?.name || "");
        // ★ Buscar transcrição em subpastas (especialmente "material")
        if (!searchFiles.length) {
          const subs = here.filter(f => f.mime_type === "application/vnd.google-apps.folder").slice(0, 5);
          for (const sf of subs) {
            const subPath = currentFolderPath + encodeURIComponent(sf.name) + "/";
            try {
              const subFiles = await invoke<FileItem[]>("list_folder", { driveIndex: drive.index, path: subPath });
              const subTransc = subFiles.filter(isTransc);
              if (subTransc.length) { searchFiles = subTransc; break; }
            } catch (_) { /* skip */ }
          }
        }
        // ★ FASE 1: Se achou transcrição, usar SÓ ELA
        if (searchFiles.length) {
          setIsaLoadingMsg("📝 Transcrição encontrada! Lendo…");
          for (const m of searchFiles.slice(0, 2)) {
            if (m.link) {
              try {
                const link = m.link.startsWith("http") ? m.link : (BASE_URL + m.link);
                const txt = await fetchText(link);
                if (txt) {
                  matContent += "\n\n--- Transcrição: " + m.name + " ---\n" + txt.substring(0, 60000);
                }
              } catch (_) { /* skip */ }
            }
          }
          if (matContent.length > 100) matSource = "transcrição";
        }
        // ★ FASE 2: Se NÃO achou transcrição, extrair PDFs
        if (matContent.length < 100) {
          setIsaLoadingMsg("📄 Sem transcrição. Extraindo material em PDF…");
          let pdfFiles = here.filter(f => {
            const ext = (f.name.split(".").pop() || "").toLowerCase();
            return ext === "pdf";
          });
          // Buscar PDFs em subpastas se não achou na pasta principal
          if (!pdfFiles.length) {
            const subs = here.filter(f => f.mime_type === "application/vnd.google-apps.folder").slice(0, 5);
            for (const sf of subs) {
              const subPath = currentFolderPath + encodeURIComponent(sf.name) + "/";
              try {
                const subFiles = await invoke<FileItem[]>("list_folder", { driveIndex: drive.index, path: subPath });
                const subPdfs = subFiles.filter(f => {
                  const ext = (f.name.split(".").pop() || "").toLowerCase();
                  return ext === "pdf";
                });
                if (subPdfs.length) { pdfFiles = subPdfs; break; }
              } catch (_) { /* skip */ }
            }
          }
          for (const m of pdfFiles.slice(0, 3)) {
            if (m.link) {
              setIsaLoadingMsg("📄 Extraindo texto do PDF: " + m.name + "…");
              try {
                const link = m.link.startsWith("http") ? m.link : (BASE_URL + m.link);
                const pdfText = await extractPdfText(link);
                if (pdfText && pdfText.length > 50) {
                  matContent += "\n\n--- Material PDF: " + m.name + " ---\n" + pdfText.substring(0, 40000);
                }
              } catch (e) {
                console.warn("PDF extract failed:", m.name, e);
              }
            }
          }
          if (matContent.length > 100) matSource = "PDF";
        }
      } catch (e) { console.warn("material extract", e); }

      if (matContent.length > 80000) matContent = matContent.substring(0, 80000) + "\n[...truncado...]";

      const courseName = currentFolderPath.split("/").filter(Boolean).slice(-1)[0] || "";
      const ctx = `Aula: ${currentFile?.name || ""}\nCurso: ${courseName}\nDrive: ${drive.name}` +
        (matSource ? `\nFonte do material: ${matSource}` : "");
      const hasContent = matContent.length > 100;
      const textSlice = hasContent ? matContent : ctx;
      const sliceCap = hasContent ? 80000 : 2000;

      // ─── 3. Prompts (replica de meggy-cache.js) ───
      const RESUMO_PROMPTS = [
        `Você é um professor especialista em concursos públicos. Leia TODO o material abaixo e crie um RESUMO PROFUNDO E DETALHADO em Markdown.\n\nREQUISITOS:\n- Mínimo 2000 caracteres\n- Estruture com ## títulos e ### subtítulos\n- Para CADA tópico: explique o conceito, dê EXEMPLOS práticos, e destaque pegadinhas de prova\n- Use **negrito** para palavras-chave e dispositivos legais\n- Use listas com marcadores para enumerações\n- Inclua uma seção ## Pegadinhas de Prova no final\n- Inclua uma seção ## Resumo Rápido com 5-10 bullets dos pontos mais importantes\n\nNÃO omita nenhum tema. Seja PROFUNDO, não conciso.\n\nMaterial:\n${textSlice.slice(0, sliceCap)}`,
        `Crie um resumo DETALHADO em Markdown deste material. Use ## títulos, **negrito** e - bullets. Inclua ## Pegadinhas de Prova no final. Material:\n${textSlice.slice(0, 20000)}`,
        `Crie um resumo em Markdown deste material. Use ## títulos e bullets. Material:\n${textSlice.slice(0, 10000)}`,
      ];
      const PILULAS_PROMPT = `Crie "Pílulas" deste material — pontos-chave para revisão rápida ANTES da prova. Formato Markdown:\n# Pílulas de Revisão\n\n## Conceitos Essenciais\n- **Conceito 1**: explicação curta com exemplo\n- **Conceito 2**: explicação curta\n\n## Pegadinhas Rápidas\n- ⚠️ Pegadinha 1\n- ⚠️ Pegadinha 2\n\n## Mnemônicos\n- Dica para memorizar\n\nMáximo 20 bullets no total. Seja OBJETIVO mas COMPLETO.\n\nConteúdo:\n${textSlice.slice(0, 15000)}`;
      const QUESTOES_PROMPT = `Você é um examinador de concurso público brasileiro experiente. Baseado neste material, gere 10 questões de concurso em JSON array. Misture:\n- 6 múltipla escolha: {"type":"mc","statement":"...","options":["a","b","c","d"],"correct":0,"legalText":"...","explanation":"...","fundamentacao":"..."}\n- 4 certo/errado (CEBRASPE): {"type":"tf","statement":"...","correct":1,"legalText":"...","explanation":"...","fundamentacao":"..."}\n\nCAMPOS:\n- statement: enunciado claro, contexto completo\n- legalText: o dispositivo legal aplicável (ex: "art. 5º, CF")\n- explanation: explicação técnica do acerto/erro\n- fundamentacao: fundamentação didática completa\n\nSem comentários, só JSON.\n\n${textSlice.slice(0, 60000)}`;

      // ─── 4. Generate in parallel (Promise.allSettled) ───
      // ★ v1.9.11: roteamento automático — o ISA já não segue o aiMode global.
      // Nuvem primeiro; só cai para o local (llama/WebLLM) se a nuvem falhar.
      setIsaLoadingMsg(`✨ Gerando resumo + pílulas + questões${matSource ? " (fonte: " + matSource + ")" : ""}… (☁️ Nuvem primeiro)\nIsto pode levar 30-90s.`);

      type AiResult = { text: string; source: "local" | "cloud" | "llama" };

      const callAiWithFallback = async (prompt: string, kind: string): Promise<AiResult> => {
        // ★ v1.9.11: ISA — NUVEM PRIMEIRO, sempre. Com o padrão local activo
        // (ordem 20:25) os resumos iriam para o local (lento); a regra própria
        // do ISA é nuvem primeiro e só cai para o local se a nuvem falhar
        // (sem internet, sessão expirada, quota).
        let cloudErr: unknown = null;
        try {
          const text = await aiGenerate(prompt, kind);
          if (text && text.length > 0) return { text, source: "cloud" };
          cloudErr = new Error("resposta vazia da nuvem");
        } catch (e) {
          cloudErr = e;
        }
        // ★ v1.9.11: as questões em JSON estrito precisam de ~4096 tokens —
        // com 2048 o JSON vinha cortado e o parse devolvia [] (aba vazia).
        const maxTokens = kind === "questoes" ? 4096 : 2048;
        // Fallback local 1: llama.cpp — falha rápido se o servidor não estiver a correr.
        try {
          const shortPrompt = prompt.slice(0, 12000); // llama.cpp can handle larger context
          const r = await llamaLocalChat(shortPrompt, undefined, maxTokens);
          if (r.ok && r.text && r.text.length >= 100) {
            return { text: r.text, source: "llama" };
          }
          console.warn("llama.cpp falhou no fallback do ISA:", r.error);
        } catch (e) {
          console.warn("llama.cpp falhou no fallback do ISA:", e);
        }
        // Fallback local 2: WebLLM — só se houver modelo configurado + WebGPU.
        if (hasLocalAIConfigured() && checkWebGPU()) {
          try {
            const shortPrompt = prompt.slice(0, 6000);
            const loaded = await ensureModelLoaded();
            if (loaded) {
              const r = await localChat(shortPrompt, { maxTokens, temperature: 0.6 });
              if (r.ok && r.text && r.text.length >= 100) {
                return { text: r.text, source: "local" };
              }
            }
          } catch (e) {
            console.warn("local AI falhou no fallback do ISA:", e);
          }
        }
        // Nenhum motor local salvou — devolve o erro original da nuvem para o
        // callIsa tratar (401 = sessão expirada → login, como na 1.9.10).
        if (cloudErr) throw cloudErr;
        return { text: "", source: "cloud" };
      };

      const callIsa = async (prompt: string, kind: string): Promise<AiResult> => {
        try { return await callAiWithFallback(prompt, kind); }
        catch (e) {
          // ★ v1.9.10: 401 = sessão expirada → login (nunca painel vazio)
          if (isAuthError(e)) { handleSessionExpired(); throw e; }
          console.warn("callIsa", kind, e);
          return { text: "", source: "cloud" };
        }
      };

      const [summaryRes, mindmapRes, questionsRes] = await Promise.all([
        (async (): Promise<AiResult> => {
          for (let i = 0; i < RESUMO_PROMPTS.length; i++) {
            const r = await callIsa(RESUMO_PROMPTS[i], "resumo");
            if (r.text && r.text.length > 200) return r;
          }
          return { text: "", source: "cloud" };
        })(),
        callIsa(PILULAS_PROMPT, "mindmap"),
        callIsa(QUESTOES_PROMPT, "questoes"),
      ]);

      // ★ v1.9.10: geração falhou nas 3 — mostrar o erro em vez de um painel
      // vazio (a causa mais comum é a sessão expirada, já tratada acima).
      if (!summaryRes.text && !mindmapRes.text && !questionsRes.text) {
        setIsaError("Não foi possível gerar o conteúdo. Verifique a ligação e tente novamente — se acabou de entrar, saia e entre de novo.");
      }

      const summaryR = stripAiReasoning(summaryRes.text);
      const mindmapR = stripAiReasoning(mindmapRes.text);
      const questionsR = stripAiReasoning(questionsRes.text);

      // ★ v1.5.0: Determine the AI source badge — if ANY call succeeded locally, show "local".
      // ★ v1.9.11: o "llama" também conta como local — antes caía para "cloud"
      // e o selo dizia "IA Nuvem" com a geração feita pelo llama.cpp.
      const sources = [summaryRes.source, mindmapRes.source, questionsRes.source];
      setAiSource(sources.includes("llama") ? "llama" : sources.includes("local") ? "local" : "cloud");

      if (isaGenRef.current !== myKey) return; // stale — user switched video

      const questions = parseQuestions(questionsR);
      // ★ v1.9.11: falhanço parcial — antes só havia erro se as 3 ramificações
      // falhassem; resumo OK + questões vazias contava como "sucesso" e a aba
      // ficava vazia sem explicação (o JSON das questões vinha cortado no
      // caminho local). Avisa quais as partes que falharam; o conteúdo bom
      // continua visível.
      const failedParts: string[] = [];
      if (!summaryR) failedParts.push("o resumo");
      if (!mindmapR) failedParts.push("as pílulas");
      if (questions.length === 0) failedParts.push("as questões");
      if (failedParts.length > 0 && failedParts.length < 3) {
        setIsaWarning(`Falha parcial: não foi possível gerar ${failedParts.join(", ")} — o resto está pronto. Toque em "Gerar agora" na aba para tentar de novo.`);
      }
      const flashcards = questions.map(q => {
        let back = "";
        if (q.type === "mc" && q.options) {
          back = String.fromCharCode(65 + q.correct) + ") " + (q.options[q.correct] || "");
        } else {
          back = (q.correct === 1) ? "Certo" : "Errado";
        }
        if (q.explanation) back += "\n\n💡 " + q.explanation;
        if (q.legalText) back += "\n\n⚖️ " + q.legalText;
        if (q.fundamentacao) back += "\n\n📚 " + q.fundamentacao;
        return { f: q.statement, b: back, type: q.type };
      });

      const gen: Record<string, unknown> = {
        summary: summaryR || null,
        mindmap: mindmapR || null,
        questions: questions.length ? questions : null,
        flashcards: flashcards.length ? flashcards : null,
        lessonName: currentFile?.name || "",
      };

      // ─── 5. Save cache (fire-and-forget) ───
      aiCacheSave(isaCacheKey, {
        summary: (gen.summary as string) || null,
        questions: (gen.questions as QuizQuestion[]) || null,
        mindmap: (gen.mindmap as string) || null,
        lessonName: (gen.lessonName as string) || "",
      }).catch((e) => {
        // ★ v1.9.11: o save silencioso escondia que nada ficou guardado —
        // avisa em vez de engolir o erro (o conteúdo continua visível).
        console.warn("aiCacheSave falhou:", e);
        setIsaWarning((prev) => prev ? `${prev} Não foi possível guardar o conteúdo gerado neste aparelho (cache local).` : "Não foi possível guardar o conteúdo gerado neste aparelho (cache local) — ele continua visível nesta sessão.");
      });

      // ★ v1.9.10 (auditoria de rotas): save de MD via POST /copy removido
      // (o /copy só copia arquivos do Drive — ver o comentário acima de
      // showISA). O cache ISA + D1 partilhado continuam a guardar o conteúdo.

      setIsaCache(gen);
      setIsaLoadingMsg(null);
    } catch (e: unknown) {
      console.error("showISA", e);
      if (isaGenRef.current !== myKey) return;
      setIsaError(e instanceof Error ? e.message : "Erro ao gerar conteúdo");
      setIsaLoadingMsg(null);
    }
  }

  // ─── Material tab click ───
  function showMaterial(i: number) {
    setActiveTab({ kind: "file", id: String(i) });
    const m = visibleMaterials[i];
    if (!m) return;
    const ext = (m.name.split(".").pop() || "").toLowerCase();
    if ((ext === "md" || ext === "txt" || ext === "html") && m.link && materialContent[i] === undefined) {
      const link = m.link.startsWith("http") ? m.link : (BASE_URL + m.link);
      setMaterialContent(prev => ({ ...prev, [i]: "" })); // mark loading
      fetchText(link).then(txt => {
        setMaterialContent(prev => ({ ...prev, [i]: txt }));
      }).catch(() => {
        setMaterialContent(prev => ({ ...prev, [i]: "Erro ao carregar." }));
      });
    }
  }

  // ─── Render guards ───
  if (!currentFile) {
    return (
      <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>
        Nenhum vídeo na playlist.
        <button onClick={onHome} style={{ ...btnStyle, marginLeft: "12px" }}>🏠 Home</button>
      </div>
    );
  }

  const fileSize = currentFile.size > 0 ? `${(currentFile.size / 1024 / 1024).toFixed(1)} MB` : "";
  const parts = currentFolderPath.split("/").filter(Boolean);

  // Build material tabs
  let materialCounter = 0;
  const fileTabs = visibleMaterials.map((m, i) => {
    const ext = (m.name.split(".").pop() || "").toLowerCase();
    const lowName = m.name.toLowerCase();
    const isTransc = lowName.includes("transcri") || ext === "txt";
    const isAiResumo = lowName.startsWith("resumo") || lowName.includes("resumo_ia") || lowName.includes("resumo-ia");
    const isEbook = lowName.includes("ebook") || lowName.includes("apostila");
    const isGenericPdf = ext === "pdf" && !isTransc && !isAiResumo && !isEbook;
    if (isGenericPdf) materialCounter++;
    let label: string;
    if (isTransc) label = "Transcrição";
    else if (isAiResumo) label = "Resumo IA";
    else if (isEbook) label = "Ebook";
    else if (isGenericPdf) label = materialCounter > 1 ? "Material " + materialCounter : "Material";
    else label = m.name.replace(/\.[^.]+$/, "").substring(0, 15);
    const icon = isTransc ? "📝" : isAiResumo ? "⭐" : isEbook ? "📖" : ext === "pdf" ? "📄" : "📃";
    return { i, label, icon };
  });

  const isaTabs = [
    { id: "summary" as const, label: "Resumo Meggy", icon: "⭐" },
    { id: "questions" as const, label: "Questões", icon: "❓" },
    { id: "mindmap" as const, label: "Pílulas", icon: "💊" },
    { id: "flashcards" as const, label: "Flashcards", icon: "🃏" },
    { id: "mapamental" as const, label: "Mapa Mental", icon: "🗺️" },
  ];

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Header with breadcrumb + mode buttons */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "10px 20px", background: "var(--surface)", borderBottom: "1px solid var(--border)",
        gap: "12px", flexWrap: "wrap",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1, flexWrap: "wrap" }}>
          <button onClick={onHome} style={{ ...btnStyle, flexShrink: 0 }}>🏠 Home</button>
          <span style={{ color: "var(--pink)", fontWeight: 700, fontSize: "18px", flexShrink: 0, display: "flex", alignItems: "center", gap: "6px" }}>
          <img src="/meggy.png" alt="Meggy" style={{ width: "24px", height: "24px", borderRadius: "4px" }} />
          Meggy
        </span>
          <div style={{ display: "flex", alignItems: "center", gap: "4px", flexWrap: "wrap", minWidth: 0 }}>
            <button onClick={onHome} style={{ ...btnStyle, padding: "4px 8px", fontSize: "12px" }}>☁️ Drives</button>
            {parts.map((part, i) => (
              <span key={i} style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>/</span>
                <button
                  onClick={() => onNavigateBreadcrumb(i)}
                  style={{
                    ...btnStyle, padding: "4px 8px", fontSize: "12px",
                    maxWidth: "160px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                  }}
                  title={part}
                >{i === 0 ? `📁 ${drive.name}` : decodeURIComponent(part)}</button>
              </span>
            ))}
            <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>/</span>
            <span
              style={{ color: "var(--pink)", fontSize: "12px", fontWeight: 600, maxWidth: "220px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
              title={currentFile.name}
            >{isAudio ? "🎵" : "🎬"} {currentFile.name}</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: "6px", flexShrink: 0, alignItems: "center" }}>
          <button
            onClick={onToggleAI}
            title={aiMode === "local" ? "WebLLM ativo (clique para llama.cpp)" : aiMode === "llama" ? "llama.cpp ativo (clique para nuvem)" : "IA da Nuvem ativa (clique para WebLLM)"}
            style={{
              ...modeBtnStyle,
              background: aiMode === "local" ? "linear-gradient(135deg,#ff8b9f,#c026d3)" : aiMode === "llama" ? "linear-gradient(135deg,#5ddeda,#3fb950)" : "var(--surface-2)",
              color: aiMode === "local" || aiMode === "llama" ? "#fff" : "var(--text)",
              borderColor: aiMode === "local" || aiMode === "llama" ? "transparent" : "var(--border)",
              opacity: aiMode === "local" && !localAiReady ? 0.6 : 1,
            }}
          >
            {aiMode === "local" ? "⚡ WebLLM" : aiMode === "llama" ? "🦙 llama.cpp" : "☁️ IA Nuvem"}
          </button>
          <button
            onClick={onManageAI}
            title="Gerenciar IA Local (instalar/desinstalar modelos)"
            style={{
              ...modeBtnStyle,
              padding: "6px 10px",
            }}
          >
            ⚙️
          </button>
          <button onClick={() => setMode("split")} style={{ ...modeBtnStyle, background: mode === "split" ? "var(--pink)" : "var(--surface-2)", color: mode === "split" ? "#fff" : "var(--text)" }}>⊟ Dividido</button>
          <button onClick={() => setMode("fv")} style={{ ...modeBtnStyle, background: mode === "fv" ? "var(--pink)" : "var(--surface-2)", color: mode === "fv" ? "#fff" : "var(--text)" }}>⚡ Foco aula</button>
          <button onClick={() => setMode("fm")} style={{ ...modeBtnStyle, background: mode === "fm" ? "var(--pink)" : "var(--surface-2)", color: mode === "fm" ? "#fff" : "var(--text)" }}>📄 Foco material</button>
        </div>
        <button onClick={onLogout} style={{ ...btnStyle, flexShrink: 0 }}>Sair</button>
      </div>

      {/* 2-column grid */}
      <div style={{
        flex: 1, overflow: "hidden", display: "grid", gap: "16px", padding: "16px",
        gridTemplateColumns: mode === "split" ? "1fr 1fr" : mode === "fv" ? "1fr 0fr" : "0fr 1fr",
        transition: "grid-template-columns 0.2s",
      }}>
        {/* LEFT — video + controls + notes + playlist */}
        <section style={{
          display: "flex", flexDirection: "column", gap: "12px", minWidth: 0,
          overflow: "auto", visibility: mode === "fm" ? "hidden" : "visible",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ fontSize: "22px", color: "var(--pink)" }}>{isAudio ? "🎵" : "🎬"}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "15px", fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{currentFile.name}</div>
              <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>{fileSize}</div>
            </div>
          </div>
          <div style={{
            background: "#000", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "16px",
            overflow: "hidden", width: "100%",
          }}>
            {!localChecked ? (
              <div style={{ padding: "28px 20px", textAlign: "center", color: "rgba(255,255,255,0.65)", fontSize: "13px" }}>A verificar ficheiro local…</div>
            ) : isAudio ? (
              <div style={{ padding: "20px", textAlign: "center" }}>
                <div style={{ fontSize: "48px", marginBottom: "12px" }}>🎵</div>
                <audio
                  ref={audioRef}
                  src={playSrc}
                  controls
                  autoPlay
                  style={{ width: "100%" }}
                  onLoadedMetadata={(e) => {
                    const media = e.target as HTMLAudioElement;
                    if (media.duration && Number.isFinite(media.duration)) durationRef.current = media.duration;
                    // ★ v1.9.10: áudio tbm retoma de onde parou (antes, só setCurrentTime).
                    if (currentFile?.link) {
                      getUserState().then((state) => {
                        const s = (state as Record<string, unknown>) || {};
                        const resume = (s.resume as Record<string, unknown>) || {};
                        const raw = resume[lessonPathOf(currentFile, currentFolderPath)] ?? resume[currentFile.link!];
                        const pos = resumeSeconds(raw);
                        if (pos > 5) media.currentTime = pos;
                      }).catch(() => { /* ignore */ });
                    }
                  }}
                  onTimeUpdate={(e) => {
                    const a = e.target as HTMLAudioElement;
                    setCurrentTime(a.currentTime);
                    if (a.duration && Number.isFinite(a.duration)) durationRef.current = a.duration;
                    if (a.duration > 0 && a.currentTime / a.duration > 0.5) markWatched();
                    saveResumePosition(a.currentTime);
                  }}
                />
              </div>
            ) : useAltPlayer ? (
              <div style={{ padding: "28px 20px", textAlign: "center", color: "#fff" }}>
                <div style={{ fontSize: "44px", marginBottom: "10px" }}>🎞️</div>
                <div style={{ fontSize: "14px", fontWeight: 600, marginBottom: "6px" }}>Leitor avançado (formato que o leitor normal não lê)</div>
                {/* ★ v1.9.21: antes, se o mpv não arrancasse, isto ficava preso
                    em "A abrir…" para sempre, sem erro nem saída. Agora o
                    erro real aparece, com "Tentar de novo" e "Voltar ao
                    leitor normal" (o ⬇ Baixar por baixo mantém-se). */}
                {altError ? (
                  <>
                    <div style={{ fontSize: "12px", color: "#ffb4a2", marginBottom: "14px", maxWidth: "520px", marginLeft: "auto", marginRight: "auto" }}>
                      ⚠ {altError}
                    </div>
                    <div style={{ display: "flex", gap: "8px", justifyContent: "center", flexWrap: "wrap" }}>
                      <button
                        onClick={() => { setAltError(null); setAltStatus(null); setAltRetry((n) => n + 1); }}
                        style={modeBtnStyle}
                      >🔄 Tentar de novo</button>
                      <button
                        onClick={() => { setAltDisabled(true); setAltError(null); setAltStatus(null); }}
                        style={modeBtnStyle}
                      >↩ Voltar ao leitor normal</button>
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.65)", marginBottom: "14px" }}>
                      {altStatus
                        ? `${altStatus.paused ? "⏸ Em pausa" : "▶ A reproduzir"} · ${fmtTime(altStatus.timePos)} / ${fmtTime(altStatus.duration)} — o vídeo está a tocar na janela do leitor avançado; o progresso é guardado como sempre.`
                        : "A abrir o leitor avançado… Se ele não aparecer, usa ⬇ Baixar e abre o ficheiro no leitor do computador."}
                    </div>
                    <div style={{ display: "flex", gap: "8px", justifyContent: "center", flexWrap: "wrap" }}>
                      <button onClick={() => invoke("mpv_command", { args: ["cycle", "pause"] }).catch(() => {})} style={modeBtnStyle}>{altStatus?.paused ? "▶ Reproduzir" : "⏸ Pausar"}</button>
                      <button onClick={() => invoke("mpv_command", { args: ["seek", -10, "relative"] }).catch(() => {})} style={modeBtnStyle}>⏪ 10s</button>
                      <button onClick={() => invoke("mpv_command", { args: ["seek", 10, "relative"] }).catch(() => {})} style={modeBtnStyle}>10s ⏩</button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <video
                key={playSrc}
                ref={videoRef}
                src={playSrc}
                controls
                autoPlay
                playsInline
                onError={() => setNativeFailed(true)}
                style={{ display: "block", width: "100%", maxHeight: "60vh", background: "#000" }}
                onLoadedMetadata={(e) => {
                  const media = e.target as HTMLVideoElement;
                  if (media.duration && Number.isFinite(media.duration)) durationRef.current = media.duration;
                  // ★ v1.9.0: Seek to saved resume position when video loads
                  // ★ v1.9.10: lê por caminho (novo) ou link (legado) e aceita
                  // a forma-objeto do servidor ({t}).
                  if (currentFile?.link) {
                    getUserState().then((state) => {
                      const s = (state as Record<string, unknown>) || {};
                      const resume = (s.resume as Record<string, unknown>) || {};
                      const raw = resume[lessonPathOf(currentFile, currentFolderPath)] ?? resume[currentFile.link!];
                      const pos = resumeSeconds(raw);
                      if (pos > 5) media.currentTime = pos;
                    }).catch(() => { /* ignore */ });
                  }
                }}
                onTimeUpdate={(e) => {
                  const t = (e.target as HTMLVideoElement).currentTime;
                  const d = (e.target as HTMLVideoElement).duration || 0;
                  setCurrentTime(t);
                  // ★ v1.5.5: Mark watched at 50% playback
                  if (d > 0 && t / d > 0.5) markWatched();
                  // ★ v1.9.0: Save resume position to server every 10s (cross-platform Win/Android/Web)
                  saveResumePosition(t);
                }}
                onEnded={() => { markWatched(); if (idx < playlist.length - 1) switchTo(idx + 1); }}
              />
            )}
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button onClick={() => switchTo(idx - 1)} disabled={idx === 0} style={{ ...modeBtnStyle, opacity: idx === 0 ? 0.4 : 1 }}>◀ Anterior</button>
            <button onClick={() => switchTo(idx + 1)} disabled={idx >= playlist.length - 1} style={{ ...modeBtnStyle, opacity: idx >= playlist.length - 1 ? 0.4 : 1 }}>Próxima ▶</button>
            <a href={videoSrc} download={currentFile.name} target="_blank" rel="noreferrer" style={{ ...modeBtnStyle, textDecoration: "none" }}>⬇ Baixar</a>
            {/* ★ v1.9.11: download offline — botão por aula + barra de progresso.
                O ficheiro baixado passa a ser a fonte ao abrir o player. */}
            {(() => {
              if (!currentFile) return null;
              const lp = lessonPathOf(currentFile, currentFolderPath);
              const dl = downloads[lp];
              if (dl?.status === "done") {
                return (
                  <span style={{ ...modeBtnStyle, background: "rgba(93,222,218,0.12)", color: "var(--teal)", borderColor: "rgba(93,222,218,0.3)", cursor: "default" }}>
                    ✓ Baixado — a tocar do ficheiro local
                  </span>
                );
              }
              if (dl?.status === "downloading") {
                const pct = dl.total > 0 ? Math.round((dl.received / dl.total) * 100) : 0;
                return (
                  <span style={{ ...modeBtnStyle, gap: "8px", cursor: "default" }}>
                    A baixar… {pct}% ({fmtBytes(dl.received)} / {fmtBytes(dl.total)})
                    <span style={{ width: "80px", height: "6px", background: "rgba(255,255,255,0.12)", borderRadius: "999px", overflow: "hidden" }}>
                      <span style={{ display: "block", height: "100%", width: `${pct}%`, background: "var(--pink)" }} />
                    </span>
                    <button
                      onClick={() => cancelDownload(lp).catch(() => {})}
                      title="Cancelar download"
                      style={{ background: "transparent", border: "none", color: "var(--text)", cursor: "pointer", fontSize: "13px", padding: "0 2px" }}
                    >✕</button>
                  </span>
                );
              }
              return (
                <button
                  onClick={() => {
                    if (!currentFile.link) return;
                    onStartDownload(videoSrc, lp, currentFile.name).catch(() => { /* o estado "error" já mostra no botão */ });
                  }}
                  style={modeBtnStyle}
                  title={dl?.status === "error" ? "O último download falhou — tocar para tentar de novo" : "Baixar a aula para ver offline"}
                >
                  {dl?.status === "error" ? "⚠ Tentar de novo" : "⬇ Baixar p/ ver offline"}
                </button>
              );
            })()}
          </div>
          {/* Notes */}
          <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "10px", padding: "12px" }}>
            <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text)", marginBottom: "8px" }}>📝 Anotações</div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Digite sua anotação..."
              style={{
                width: "100%", background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.09)", borderRadius: "6px",
                padding: "8px", color: "var(--text)", fontFamily: "inherit",
                fontSize: "13px", resize: "vertical", outline: "none",
              }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "6px" }}>
              <span onClick={seekToTime} style={{ cursor: "pointer", fontSize: "12px", color: "var(--teal)" }}>{fmtTime(currentTime)}</span>
              <button onClick={saveNote} style={{ background: "rgba(255,139,159,0.12)", border: "1px solid rgba(255,139,159,0.3)", color: "var(--pink)", borderRadius: "6px", padding: "4px 10px", fontSize: "12px", cursor: "pointer" }}>💾 Salvar</button>
            </div>
            <div style={{ marginTop: "8px" }}>
              {notesList.map((n, i) => (
                <div key={i} style={{ padding: "8px", borderRadius: "6px", background: "rgba(255,255,255,0.04)", marginTop: "6px", fontSize: "12px" }}>
                  <span style={{ color: "var(--teal)" }}>{n.time}</span> {n.text}
                </div>
              ))}
            </div>
          </div>
          {/* Playlist */}
          <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "10px", padding: "8px" }}>
            <div style={{ display: "flex", gap: "6px", marginBottom: "6px" }}>
              <button
                onClick={() => setPlaylistOpen(!playlistOpen)}
                style={{ ...modeBtnStyle, flex: 1, justifyContent: "flex-start", padding: "8px 10px", fontSize: "12px" }}
              >
                <strong>📋 Playlist</strong>
                <span style={{ fontSize: "11px", color: "var(--text-muted)", marginLeft: "6px" }}>{idx + 1} / {playlist.length}</span>
                <span style={{ marginLeft: "auto" }}>{playlistOpen ? "▲" : "▼"}</span>
              </button>
              <button
                onClick={async () => {
                  if (interfolderLoading || !currentFile) return;
                  setInterfolderLoading(true);
                  await onLoadInterfolder(currentFile);
                  setInterfolderLoading(false);
                  setPlaylistOpen(true);
                }}
                title="Carregar vídeos de pastas adjacentes (interfolder)"
                style={{ ...modeBtnStyle, padding: "8px 10px", fontSize: "12px", whiteSpace: "nowrap", background: interfolderLoading ? "rgba(255,139,159,0.2)" : "rgba(255,139,159,0.08)", borderColor: "rgba(255,139,159,0.3)" }}
              >
                {interfolderLoading ? "⏳" : "📂"} Interfolder
              </button>
            </div>
            {playlistOpen && (
              <div style={{
                overflowY: "auto", border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: "10px", padding: "6px", background: "rgba(0,0,0,0.2)",
                maxHeight: "240px", marginTop: "6px",
              }}>
                {playlist.map((v, i) => {
                  const vLink = v.link || "";
                  const isWatched = watchedSet.has(vLink);
                  return (
                  <div
                    key={v.id + i}
                    onClick={() => { if (i !== idx) switchTo(i); }}
                    title={v.name}
                    style={{
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      padding: "6px 8px", borderRadius: "6px", cursor: "pointer", fontSize: "12px",
                      color: i === idx ? "var(--pink)" : isWatched ? "var(--teal)" : "var(--text-muted)",
                      background: i === idx ? "rgba(255,139,159,0.12)" : "transparent",
                      opacity: isWatched && i !== idx ? 0.7 : 1,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {i === idx ? "▶ " : isWatched ? "✓ " : "🎬 "}<span style={{ fontWeight: i === idx ? 600 : 400, textDecoration: isWatched && i !== idx ? "line-through" : "none" }}>{v.name}</span>
                    </div>
                    <span style={{ fontSize: "10px", color: "var(--text-muted)", marginLeft: "8px" }}>{v.size > 0 ? `${(v.size / 1024 / 1024).toFixed(1)}MB` : ""}</span>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT — materials + ISA tabs */}
        <aside style={{
          display: "flex", flexDirection: "column", gap: "8px", minWidth: 0,
          overflow: "hidden", visibility: mode === "fv" ? "hidden" : "visible",
        }}>
          {/* Tabs */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {materialsLoading ? (
              <span style={{ fontSize: "12px", color: "var(--text-muted)", padding: "8px" }}>Buscando materiais…</span>
            ) : fileTabs.length === 0 ? (
              <span style={{ fontSize: "12px", color: "var(--text-muted)", padding: "8px" }}>Sem materiais na pasta</span>
            ) : (
              fileTabs.map(t => (
                <button
                  key={t.i}
                  onClick={() => showMaterial(t.i)}
                  style={tabStyle(activeTab.kind === "file" && activeTab.id === String(t.i))}
                >
                  <span style={{ fontSize: "16px" }}>{t.icon}</span>
                  <span style={{ fontSize: "13px", fontWeight: 600 }}>{t.label}</span>
                </button>
              ))
            )}
            {isaTabs.map(t => (
              <button
                key={t.id}
                onClick={() => {
                  if (t.id === "mapamental") {
                    setActiveTab({ kind: "isa", id: "mapamental" });
                    setIsaError(null);
                    setIsaWarning(null);
                  } else {
                    showISA(t.id as "summary" | "questions" | "mindmap" | "flashcards");
                  }
                }}
                style={isaTabStyle(activeTab.kind === "isa" && activeTab.id === t.id)}
              >
                <span style={{ fontSize: "16px" }}>{t.icon}</span>
                <span style={{ fontSize: "13px", fontWeight: 600 }}>{t.label}</span>
              </button>
            ))}
          </div>
          {/* Status */}
          <div style={{ fontSize: "11px", color: "var(--text-muted)", padding: "2px 0", display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <strong style={{ color: "var(--pink)" }}>📚 Materiais da aula</strong>
            <span>
              {materialsLoading ? "buscando…" : visibleMaterials.length > 0 ? `${visibleMaterials.length} material(is)` : "sem material"}
            </span>
            {/* ★ v1.5.0: AI source badge */}
            {aiSource && (
              <span
                style={{
                  padding: "2px 8px",
                  borderRadius: "999px",
                  fontSize: "10px",
                  fontWeight: 600,
                  marginLeft: "auto",
                  background: aiSource === "local" ? "rgba(255,139,159,0.12)" : "rgba(139,148,158,0.12)",
                  color: aiSource === "local" ? "var(--pink)" : "var(--text-muted)",
                  border: aiSource === "local" ? "1px solid rgba(255,139,159,0.3)" : "1px solid rgba(139,148,158,0.2)",
                }}
                title={aiSource === "local" ? "Conteúdo gerado pela IA Local (WebLLM)" : aiSource === "llama" ? "Conteúdo gerado pela IA Local (llama.cpp)" : "Conteúdo gerado pela IA da Nuvem"}
              >
                {aiSource === "local" ? "⚡ WebLLM" : aiSource === "llama" ? "🦙 llama.cpp" : "☁️ IA Nuvem"}
              </span>
            )}
          </div>
          {/* ★ v1.9.11: aviso de falhanço parcial da geração — visível em
              todas as abas ISA, sem esconder o conteúdo que deu certo. */}
          {activeTab.kind === "isa" && isaWarning && (
            <div style={{
              background: "rgba(255,170,0,0.12)",
              border: "1px solid rgba(255,170,0,0.4)",
              borderRadius: "12px", padding: "10px 14px",
              display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px",
            }}>
              <span style={{ color: "#ffb020", fontWeight: 600, fontSize: "12px" }}>⚠️ {isaWarning}</span>
              <button onClick={() => setIsaWarning(null)} style={{ ...btnStyle, background: "transparent", borderColor: "rgba(255,170,0,0.4)", color: "#ffb020", padding: "4px 10px", fontSize: "12px" }}>
                ✕
              </button>
            </div>
          )}
          {/* Body */}
          <div style={{
            background: "rgba(22,27,38,0.72)", border: "1px solid rgba(255,255,255,0.09)",
            borderRadius: "16px", flex: 1, overflow: "hidden", minHeight: "420px",
          }}>
            {activeTab.kind === "file" && (
              <MaterialViewer
                file={visibleMaterials[parseInt(activeTab.id)]}
                content={materialContent[parseInt(activeTab.id)]}
              />
            )}
            {activeTab.kind === "isa" && activeTab.id === "mapamental" && currentFile && (
              <MindMapPanel
                key={lessonPathOf(currentFile, currentFolderPath)}
                lessonName={currentFile.name}
                coursePath={lessonPathOf(currentFile, currentFolderPath)}
                driveIndex={drive.index}
                folderPath={currentFolderPath}
              />
            )}
            {activeTab.kind === "isa" && activeTab.id !== "mapamental" && (
              <ISAPanel
                type={activeTab.id as "summary" | "questions" | "mindmap" | "flashcards"}
                cache={isaCache}
                loadingMsg={isaLoadingMsg}
                error={isaError}
                lessonName={currentFile.name}
                onRetry={() => showISA(activeTab.id as "summary" | "questions" | "mindmap" | "flashcards")}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MaterialViewer — PDF iframe / MD rendered / fallback link
// ═══════════════════════════════════════════════════════════════
function MaterialViewer({ file, content }: { file?: FileItem; content?: string }) {
  const [pdfSrc, setPdfSrc] = useState<string>("");
  const [pdfLoadedLink, setPdfLoadedLink] = useState<string>("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string>("");

  const pdfLinkKey = file?.link || "";
  useEffect(() => {
    setPdfError("");
    if (!file) { setPdfSrc(""); setPdfLoadedLink(""); return; }
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (ext !== "pdf" || !file.link) { setPdfSrc(""); setPdfLoadedLink(""); return; }
    // ★ v1.9.1: Only skip download if we ALREADY loaded THIS exact link
    if (pdfLoadedLink === file.link && pdfSrc) return;
    setPdfLoading(true);
    setPdfSrc(""); // Clear old PDF while loading new one
    const link = file.link.startsWith("http") ? file.link : (BASE_URL + file.link);
    const pdfLink = link.includes("inline=") ? link : link + (link.includes("?") ? "&" : "?") + "inline=true";
    downloadToTemp(pdfLink)
      .then((path) => {
        const src = convertFileSrc(path);
        setPdfSrc(src);
        setPdfLoadedLink(file.link!);
        setPdfLoading(false);
      })
      .catch((e) => {
        setPdfError(String(e));
        setPdfLoading(false);
      });
  }, [pdfLinkKey]);

  if (!file) {
    return (
      <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>
        <div style={{ fontSize: "34px", marginBottom: "8px" }}>📄</div>
        Selecione um material.
      </div>
    );
  }
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  let link = file.link ? (file.link.startsWith("http") ? file.link : (BASE_URL + file.link)) : "";

  if (ext === "pdf") {
    if (pdfLoading) {
      return (
        <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>
          <div style={{ width: "40px", height: "40px", borderRadius: "50%", border: "3px solid rgba(255,139,159,0.3)", borderTopColor: "var(--pink)", margin: "0 auto 14px", animation: "meggy-spin 1s linear infinite" }} />
          <div>Baixando PDF…</div>
          <style>{`@keyframes meggy-spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      );
    }
    if (pdfError) {
      return (
        <div style={{ padding: "40px", textAlign: "center", color: "var(--pink)" }}>
          <div style={{ fontSize: "34px", marginBottom: "8px" }}>⚠️</div>
          <div>Erro ao carregar PDF: {pdfError}</div>
          <a href={link} download={file.name} target="_blank" rel="noreferrer" style={{ ...modeBtnStyle, marginTop: "12px", textDecoration: "none", display: "inline-block" }}>⬇ Baixar</a>
        </div>
      );
    }
    if (pdfSrc) {
      return <iframe src={pdfSrc} style={{ width: "100%", height: "100%", border: "none", borderRadius: "16px" }} title={file.name} />;
    }
    return <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>Carregando…</div>;
  }
  if ((ext === "md" || ext === "txt" || ext === "html") && link) {
    if (content === undefined) {
      return <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>Carregando…</div>;
    }
    if (!content) {
      return <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>Vazio.</div>;
    }
    return (
      <div style={{ width: "100%", height: "100%", overflow: "auto" }}>
        <div style={{
          marginBottom: "12px", padding: "8px 12px",
          background: "rgba(255,139,159,0.08)", border: "1px solid rgba(255,139,159,0.2)",
          borderRadius: "8px 8px 0 0",
          display: "flex", justifyContent: "space-between", alignItems: "center",
          position: "sticky", top: 0, zIndex: 2, backdropFilter: "blur(8px)",
        }}>
          <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>📃 {file.name}</span>
          <a
            href={link}
            download={file.name}
            target="_blank"
            rel="noreferrer"
            style={{
              background: "rgba(255,139,159,0.12)", border: "1px solid rgba(255,139,159,0.3)",
              color: "var(--pink)", borderRadius: "6px", padding: "4px 10px", fontSize: "12px",
              textDecoration: "none",
            }}
          >⬇ Baixar</a>
        </div>
        <div
          style={{ padding: "16px", color: "var(--text)", fontSize: "14px", lineHeight: 1.6 }}
          dangerouslySetInnerHTML={{ __html: mdToHtml(content) }}
        />
      </div>
    );
  }
  if (link) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <a href={link} target="_blank" rel="noreferrer" style={{ ...btnStyle, textDecoration: "none" }}>⬇ Abrir</a>
      </div>
    );
  }
  return <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>Sem preview</div>;
}

// ═══════════════════════════════════════════════════════════════
// ISAPanel — Resumo / Questões / Pílulas / Flashcards
// ═══════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
// IsaToolbar — toolbar with PDF download + Copy buttons (v1.6.9)
// ═══════════════════════════════════════════════════════════════
function IsaToolbar({ content, lessonName, label }: { content: string; lessonName: string; label: string }) {
  const [copied, setCopied] = useState(false);

  function downloadPdf() {
    // ★ v1.6.9: Open a new window with styled HTML and trigger print-to-PDF
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${label} — ${lessonName}</title>
      <style>
        body { font-family: Georgia, serif; max-width: 800px; margin: 40px auto; padding: 20px; color: #1a1a1a; line-height: 1.7; }
        h1 { color: #d6336c; border-bottom: 2px solid #d6336c; padding-bottom: 8px; }
        h2 { color: #c026d3; margin-top: 28px; }
        h3 { color: #6f42c1; }
        pre { background: #f6f8fa; padding: 12px; border-radius: 6px; overflow: auto; font-size: 13px; }
        code { background: #f6f8fa; padding: 2px 6px; border-radius: 3px; font-size: 13px; }
        table { border-collapse: collapse; width: 100%; margin: 12px 0; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background: #f6f8fa; }
        blockquote { border-left: 4px solid #d6336c; margin: 12px 0; padding: 8px 16px; background: #fff5f8; }
        @media print { body { margin: 0; } }
      </style></head><body><h1>🐩 Meggy — ${label}</h1><p><strong>Aula:</strong> ${lessonName}</p><hr>
      ${mdToHtml(content)}</body></html>`;
    const w = window.open("", "_blank");
    if (w) {
      w.document.write(html);
      w.document.close();
      setTimeout(() => { w.print(); }, 500);
    }
  }

  async function copyContent() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) { /* ignore */ }
  }

  return (
    <div style={{
      display: "flex", gap: "8px", padding: "8px 12px",
      background: "rgba(255,255,255,0.04)", borderBottom: "1px solid rgba(255,255,255,0.08)",
      alignItems: "center", flexShrink: 0,
    }}>
      <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>{label}</span>
      <div style={{ marginLeft: "auto", display: "flex", gap: "6px" }}>
        <button onClick={downloadPdf} title="Baixar como PDF" style={{ ...modeBtnStyle, padding: "4px 10px", fontSize: "12px" }}>📄 PDF</button>
        <button onClick={copyContent} title="Copiar texto" style={{ ...modeBtnStyle, padding: "4px 10px", fontSize: "12px" }}>{copied ? "✓ Copiado" : "📋 Copiar"}</button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ISAPanel — Inline Study Assistant panel (summary/questions/mindmap/flashcards)
// ═══════════════════════════════════════════════════════════════
function ISAPanel({
  type, cache, loadingMsg, error, lessonName, onRetry,
}: {
  type: "summary" | "questions" | "mindmap" | "flashcards";
  cache: Record<string, unknown> | null;
  loadingMsg: string | null;
  error: string | null;
  lessonName: string;
  onRetry: () => void;
}) {
  if (loadingMsg) {
    return (
      <div style={{ maxWidth: "560px", margin: "0 auto", padding: "30px 20px", textAlign: "center" }}>
        <div style={{
          width: "40px", height: "40px", borderRadius: "50%",
          border: "3px solid rgba(255,139,159,0.3)", borderTopColor: "var(--pink)",
          margin: "0 auto 14px", animation: "meggy-spin 1s linear infinite",
        }} />
        <div style={{ fontSize: "13px", lineHeight: 1.6, color: "var(--text)", whiteSpace: "pre-wrap" }}>{loadingMsg}</div>
        <div style={{ marginTop: "14px", fontSize: "11px", color: "var(--text-muted)", fontStyle: "italic" }}>
          ℹ️ Não feche esta aba — a geração continua em segundo plano.
        </div>
        <style>{`@keyframes meggy-spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }
  if (error) {
    return (
      <div style={{ padding: "20px", color: "var(--pink)", textAlign: "center" }}>
        <div style={{ fontSize: "36px", marginBottom: "12px" }}>⚠️</div>
        <div style={{ fontWeight: 600, marginBottom: "8px" }}>Erro ao gerar conteúdo</div>
        <div style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "16px" }}>{error}</div>
        <button onClick={onRetry} style={{
          padding: "8px 16px",
          background: "linear-gradient(135deg,#ff8b9f,#c026d3)", color: "#fff",
          border: "none", borderRadius: "8px", cursor: "pointer", fontSize: "14px", fontWeight: 600,
        }}>↻ Tentar novamente</button>
      </div>
    );
  }
  if (!cache) {
    return (
      <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>
        <div style={{ fontSize: "32px", marginBottom: "12px" }}>⭐</div>
        <div style={{ marginBottom: "12px" }}>Conteúdo não gerado ainda.</div>
        <button onClick={onRetry} style={btnStyle}>Gerar agora</button>
      </div>
    );
  }

  if (type === "summary") {
    const v = cache.summary as string | null | undefined;
    if (!v) return <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>Não foi possível gerar o resumo. Tente novamente.</div>;
    return (
      <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <IsaToolbar content={v} lessonName={lessonName} label="Resumo" />
        <div
          style={{ flex: 1, overflow: "auto", padding: "16px", color: "var(--text)", fontSize: "14px", lineHeight: 1.6 }}
          dangerouslySetInnerHTML={{ __html: mdToHtml(v) }}
        />
      </div>
    );
  }
  if (type === "mindmap") {
    const v = cache.mindmap as string | null | undefined;
    if (!v) return <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>Não foi possível gerar pílulas. Tente novamente.</div>;
    return (
      <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <IsaToolbar content={v} lessonName={lessonName} label="Pílulas" />
        <div
          style={{ flex: 1, overflow: "auto", padding: "16px", color: "var(--text)", fontSize: "14px", lineHeight: 1.6 }}
          dangerouslySetInnerHTML={{ __html: mdToHtml(v) }}
        />
      </div>
    );
  }
  if (type === "questions") {
    const qs = cache.questions as QuizQuestion[] | null | undefined;
    if (!qs || !qs.length) return <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>Não foi possível gerar questões. Tente novamente.</div>;
    return <QuizView questions={qs} onRegenerate={onRetry} />;
  }
  if (type === "flashcards") {
    const fs = cache.flashcards as { f: string; b: string; type?: string }[] | null | undefined;
    if (!fs || !fs.length) return <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>Sem flashcards. Gere as questões primeiro.</div>;
    return <FlashcardDeck flashcards={fs} />;
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════
// QuizView — interactive quiz
// ═══════════════════════════════════════════════════════════════
// ★ v1.9.12: durationSec (só o simulado passa) = cronómetro — ao esgotar,
// envia as respostas sozinho; onFinish avisa o fim uma só vez (p/ o
// histórico do simulado). Sem durationSec, comporta-se como antes (ISA).
function QuizView({ questions, onRegenerate, durationSec, onFinish }: { questions: QuizQuestion[]; onRegenerate?: () => void; durationSec?: number; onFinish?: (score: number, total: number) => void }) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [deadline, setDeadline] = useState<number | null>(durationSec != null ? Date.now() + durationSec * 1000 : null);
  const [timeLeft, setTimeLeft] = useState<number | null>(durationSec != null ? durationSec : null);
  const finishedRef = useRef(false);

  const score = questions.reduce((acc, q, i) => acc + (answers[i] === q.correct ? 1 : 0), 0);

  useEffect(() => {
    if (deadline == null || submitted) return;
    const t = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setTimeLeft(left);
      if (left <= 0) { setSubmitted(true); clearInterval(t); }
    }, 1000);
    return () => clearInterval(t);
  }, [deadline, submitted]);

  useEffect(() => {
    if (submitted && !finishedRef.current) {
      finishedRef.current = true;
      onFinish?.(score, questions.length);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted]);

  function handleRestart() {
    setSubmitted(false);
    setAnswers({});
    finishedRef.current = false;
    if (durationSec != null) {
      const d = Date.now() + durationSec * 1000;
      setDeadline(d);
      setTimeLeft(durationSec);
    }
  }

  return (
    <div style={{ height: "100%", overflow: "auto", padding: "16px" }}>
      {durationSec != null && !submitted && timeLeft != null && (
        <div style={{
          padding: "10px 16px", background: timeLeft <= 60 ? "rgba(255,139,159,0.12)" : "rgba(255,255,255,0.04)",
          border: timeLeft <= 60 ? "1px solid rgba(255,139,159,0.4)" : "1px solid rgba(255,255,255,0.08)", borderRadius: "8px",
          marginBottom: "16px", color: timeLeft <= 60 ? "#ff8b9f" : "var(--text)", fontWeight: 600, fontSize: "14px",
          display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px",
        }}>
          <span>⏱ Tempo restante: {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}</span>
          <span style={{ fontWeight: 400, fontSize: "12px", color: "var(--text-muted)" }}>{Object.keys(answers).length} de {questions.length} respondidas</span>
        </div>
      )}
      {submitted && (
        <div style={{
          padding: "12px 16px", background: "rgba(93,222,218,0.08)",
          border: "1px solid rgba(93,222,218,0.3)", borderRadius: "8px",
          marginBottom: "16px", color: "var(--teal)", fontWeight: 600,
          display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px",
        }}>
          <span>🎯 Pontuação: {score} / {questions.length}</span>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button onClick={handleRestart} style={{ ...modeBtnStyle, fontSize: "12px" }}>↺ Reiniciar</button>
            {onRegenerate && (
              <button onClick={onRegenerate} style={{ ...modeBtnStyle, fontSize: "12px", background: "linear-gradient(135deg,#ff8b9f,#c026d3)", color: "#fff", border: "none" }}>🔄 Gerar mais questões</button>
            )}
          </div>
        </div>
      )}
      {questions.map((q, i) => {
        const selected = answers[i];
        return (
          <div key={i} style={{ marginBottom: "20px", padding: "14px", background: "rgba(255,255,255,0.03)", borderRadius: "8px" }}>
            <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text)", marginBottom: "10px" }}>
              <span style={{ color: "var(--pink)", marginRight: "6px" }}>{i + 1}.</span>
              {q.statement}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {q.options.map((opt, j) => {
                const isSelected = selected === j;
                const isCorrect = q.correct === j;
                const showColor = submitted && (isSelected || isCorrect);
                return (
                  <button
                    key={j}
                    onClick={() => !submitted && setAnswers(prev => ({ ...prev, [i]: j }))}
                    style={{
                      padding: "8px 12px", borderRadius: "6px",
                      cursor: submitted ? "default" : "pointer",
                      background: showColor
                        ? (isCorrect ? "rgba(93,222,218,0.15)" : "rgba(255,139,159,0.15)")
                        : (isSelected ? "rgba(255,139,159,0.08)" : "rgba(255,255,255,0.03)"),
                      border: showColor
                        ? (isCorrect ? "1px solid rgba(93,222,218,0.5)" : "1px solid rgba(255,139,159,0.5)")
                        : (isSelected ? "1px solid rgba(255,139,159,0.3)" : "1px solid rgba(255,255,255,0.08)"),
                      color: "var(--text)", textAlign: "left", fontSize: "13px",
                    }}
                  >
                    {q.type === "mc" ? `${String.fromCharCode(65 + j)}) ` : ""}{opt}
                    {submitted && isCorrect && " ✓"}
                    {submitted && isSelected && !isCorrect && " ✗"}
                  </button>
                );
              })}
            </div>
            {submitted && (q.explanation || q.legalText || q.fundamentacao) && (
              <div style={{
                marginTop: "10px", padding: "10px",
                background: "rgba(255,255,255,0.04)", borderRadius: "6px",
                fontSize: "12px", color: "var(--text-muted)",
              }}>
                {q.legalText && <div style={{ marginBottom: "4px" }}>⚖️ <strong>{q.legalText}</strong></div>}
                {q.explanation && <div style={{ marginBottom: "4px" }}>💡 {q.explanation}</div>}
                {q.fundamentacao && <div>📚 {q.fundamentacao}</div>}
              </div>
            )}
          </div>
        );
      })}
      {!submitted ? (
        <button
          onClick={() => setSubmitted(true)}
          style={{
            padding: "10px 20px", background: "linear-gradient(135deg,#ff8b9f,#c026d3)",
            color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer",
            fontSize: "14px", fontWeight: 600,
          }}
        >Enviar respostas</button>
      ) : (
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "8px" }}>
          <button onClick={handleRestart} style={btnStyle}>↺ Reiniciar</button>
          {onRegenerate && (
            <button onClick={onRegenerate} style={{ ...btnStyle, background: "linear-gradient(135deg,#ff8b9f,#c026d3)", color: "#fff", border: "none" }}>🔄 Gerar mais questões</button>
          )}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SimuladoView — Simulados do banco de questões (v1.9.12)
// Mesma lógica da página de simulados do site: escolhe-se a matéria
// e o assunto, a quantidade e o tempo; as questões vêm do banco
// partilhado (rotas do worker: question-bank/lists, question-topics,
// shared-flashcards?kind=question, com paginação até esgotar).
// Responde-se primeiro e só depois se vê o feedback — regra da casa.
// O resultado fica no histórico local (localStorage, como no site).
// ═══════════════════════════════════════════════════════════════
interface SimuladoHistoryEntry {
  date: string;
  title: string;
  total: number;
  hits: number;
  durationMin: number;
}

function SimuladoView({ onSessionExpired }: { onSessionExpired: () => void }) {
  const [listsLoading, setListsLoading] = useState(true);
  const [listsError, setListsError] = useState<string | null>(null);
  const [disciplines, setDisciplines] = useState<string[]>([]);
  const [topicsByDiscipline, setTopicsByDiscipline] = useState<Record<string, string[]>>({});
  const [discipline, setDiscipline] = useState<string>("");
  const [topics, setTopics] = useState<{ topic: string; count: number }[]>([]);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [topic, setTopic] = useState<string>("");
  const [count, setCount] = useState(10);
  const [minutes, setMinutes] = useState(30);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [run, setRun] = useState<{ key: number; title: string; questions: QuizQuestion[]; durationSec: number } | null>(null);
  const [history, setHistory] = useState<SimuladoHistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem("meggy-simulados-v1");
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? (arr as SimuladoHistoryEntry[]) : [];
    } catch (_) { return []; }
  });

  useEffect(() => {
    let cancelled = false;
    bankGet("/api/ai/question-bank/lists")
      .then((data) => {
        if (cancelled) return;
        const d = data as { disciplines?: unknown; topics?: unknown };
        const discs = Array.isArray(d.disciplines) ? (d.disciplines as unknown[]).map(String).filter(Boolean) : [];
        const tps = (d.topics && typeof d.topics === "object" ? d.topics : {}) as Record<string, unknown>;
        const map: Record<string, string[]> = {};
        for (const k of Object.keys(tps)) {
          map[k] = Array.isArray(tps[k]) ? (tps[k] as unknown[]).map(String).filter(Boolean) : [];
        }
        setDisciplines(discs);
        setTopicsByDiscipline(map);
        setListsLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        if (isAuthError(e)) { onSessionExpired(); return; }
        setListsError("Não foi possível carregar as matérias do banco. Verifica a ligação e tenta de novo.");
        setListsLoading(false);
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function selectDiscipline(d: string) {
    setDiscipline(d);
    setTopic("");
    setTopics([]);
    if (!d) return;
    setTopicsLoading(true);
    try {
      const data = await bankGet(`/api/ai/question-topics?subject=${encodeURIComponent(d)}`);
      const t = (data as { topics?: unknown }).topics;
      const list = Array.isArray(t)
        ? (t as { topic?: unknown; count?: unknown }[]).map((x) => ({ topic: String(x.topic ?? "A classificar"), count: Number(x.count) || 0 })).filter((x) => x.count > 0)
        : [];
      setTopics(list);
    } catch (e) {
      if (isAuthError(e)) { onSessionExpired(); return; }
      // sem contagens, usam-se os assuntos do /lists (sem número)
      setTopics((topicsByDiscipline[d] || []).map((tp) => ({ topic: tp, count: 0 })));
    } finally {
      setTopicsLoading(false);
    }
  }

  function fisherYates<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  async function startSimulado() {
    if (!discipline || starting) return;
    setStarting(true);
    setStartError(null);
    try {
      const base = `/api/ai/shared-flashcards?subject=${encodeURIComponent(discipline)}&kind=question&limit=500`;
      const url = topic ? `${base}&topic=${encodeURIComponent(topic)}` : base;
      let items: Record<string, unknown>[] = [];
      let offset = 0;
      for (;;) {
        const data = await bankGet(`${url}&offset=${offset}`);
        const page = (data as { items?: unknown }).items;
        if (!Array.isArray(page) || !page.length) break;
        items = items.concat(page as Record<string, unknown>[]);
        if (page.length < 500) break;
        offset += page.length;
        if (offset >= 5000) break; // tecto de segurança — 5000 questões chegam
      }
      // normaliza p/ o formato do parseQuestions (legal_text → legalText)
      const normalized = items.map((it) => ({
        ...it,
        legalText: (it.legalText as string | undefined) ?? (it.legal_text as string | undefined) ?? (it.fundamentacao as string | undefined) ?? "",
      }));
      const parsed = parseQuestions(JSON.stringify(normalized));
      // dedup por enunciado (o banco tem linhas duplicadas)
      const seen = new Set<string>();
      const pool = parsed.filter((q) => {
        const k = q.statement.trim().toLowerCase();
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      if (pool.length < 5) {
        setStartError(`Só há ${pool.length} questões neste ${topic ? "assunto" : "matéria"} — o simulado precisa de pelo menos 5. Escolhe outro assunto.`);
        setStarting(false);
        return;
      }
      const picked = fisherYates(pool).slice(0, Math.min(count, pool.length));
      setRun({
        key: Date.now(),
        title: `${discipline}${topic ? " — " + topic : " — Todos os assuntos"}`,
        questions: picked,
        durationSec: minutes * 60,
      });
    } catch (e) {
      if (isAuthError(e)) { onSessionExpired(); return; }
      setStartError("Não foi possível carregar as questões. Verifica a ligação e tenta de novo.");
    } finally {
      setStarting(false);
    }
  }

  function handleFinish(score: number, total: number) {
    if (!run) return;
    const entry: SimuladoHistoryEntry = {
      date: new Date().toISOString(),
      title: run.title,
      total,
      hits: score,
      durationMin: minutes,
    };
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 20);
      try { localStorage.setItem("meggy-simulados-v1", JSON.stringify(next)); } catch (_) { /* sem espaço — o histórico fica só em memória */ }
      return next;
    });
  }

  if (run) {
    return (
      <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px", flexWrap: "wrap" }}>
          <button onClick={() => setRun(null)} style={btnStyle}>← Novo simulado</button>
          <div>
            <div style={{ color: "var(--text)", fontWeight: 700, fontSize: "16px" }}>📝 {run.title}</div>
            <div style={{ color: "var(--text-muted)", fontSize: "12px" }}>{run.questions.length} questões · {minutes} min</div>
          </div>
        </div>
        <div style={{ flex: 1, minHeight: 0, background: "var(--surface)", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.08)" }}>
          <QuizView key={run.key} questions={run.questions} durationSec={run.durationSec} onFinish={handleFinish} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: "100%", overflow: "auto" }}>
      <h1 style={{ fontSize: "22px", fontWeight: 800, color: "var(--text)", margin: "0 0 6px" }}>📝 Simulados</h1>
      <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: "0 0 20px", lineHeight: 1.5 }}>
        Monta um simulado com as questões do banco partilhado — escolhe a matéria, o assunto, a quantidade e o tempo.
      </p>
      {listsLoading && (
        <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>A carregar as matérias do banco…</div>
      )}
      {listsError && (
        <div style={{ padding: "12px 16px", background: "rgba(255,139,159,0.12)", border: "1px solid rgba(255,139,159,0.4)", borderRadius: "8px", color: "#ff8b9f", fontSize: "13px", marginBottom: "16px" }}>
          {listsError}
        </div>
      )}
      {!listsLoading && !listsError && disciplines.length === 0 && (
        <div style={{ padding: "12px 16px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px", color: "var(--text-muted)", fontSize: "13px" }}>
          O banco ainda não tem matérias — gera questões numa aula para o simulado ter de onde tirar.
        </div>
      )}
      {!listsLoading && disciplines.length > 0 && (
        <>
          <div style={{ marginBottom: "16px" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>Matéria</div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {disciplines.map((d) => (
                <button
                  key={d}
                  onClick={() => selectDiscipline(d)}
                  style={{
                    ...modeBtnStyle, fontSize: "12px",
                    ...(discipline === d ? { background: "linear-gradient(135deg,#ff8b9f,#c026d3)", color: "#fff", border: "none" } : {}),
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          {discipline && (
            <div style={{ marginBottom: "16px" }}>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>Assunto</div>
              {topicsLoading && <div style={{ color: "var(--text-muted)", fontSize: "13px" }}>A carregar os assuntos…</div>}
              {!topicsLoading && topics.length > 0 && (
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    onClick={() => setTopic("")}
                    style={{
                      ...modeBtnStyle, fontSize: "12px",
                      ...(topic === "" ? { background: "linear-gradient(135deg,#ff8b9f,#c026d3)", color: "#fff", border: "none" } : {}),
                    }}
                  >
                    Todos os assuntos
                  </button>
                  {topics.map((t) => (
                    <button
                      key={t.topic}
                      onClick={() => setTopic(t.topic)}
                      style={{
                        ...modeBtnStyle, fontSize: "12px",
                        ...(topic === t.topic ? { background: "linear-gradient(135deg,#ff8b9f,#c026d3)", color: "#fff", border: "none" } : {}),
                      }}
                    >
                      {t.topic}{t.count > 0 ? ` (${t.count})` : ""}
                    </button>
                  ))}
                </div>
              )}
              {!topicsLoading && topics.length === 0 && (
                <div style={{ color: "var(--text-muted)", fontSize: "13px" }}>Sem assuntos com questões nesta matéria.</div>
              )}
            </div>
          )}
          {discipline && (
            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center", marginBottom: "16px" }}>
              <label style={{ fontSize: "13px", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "8px" }}>
                Questões:
                <select value={count} onChange={(e) => setCount(Number(e.target.value))} style={{ background: "var(--surface)", color: "var(--text)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "6px", padding: "6px 8px", fontSize: "13px" }}>
                  {[5, 10, 20, 30].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <label style={{ fontSize: "13px", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "8px" }}>
                Tempo (min):
                <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} style={{ background: "var(--surface)", color: "var(--text)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "6px", padding: "6px 8px", fontSize: "13px" }}>
                  {[15, 30, 60, 90].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <button
                onClick={startSimulado}
                disabled={starting}
                style={{
                  padding: "10px 20px", background: "linear-gradient(135deg,#ff8b9f,#c026d3)",
                  color: "#fff", border: "none", borderRadius: "8px", cursor: starting ? "default" : "pointer",
                  fontSize: "14px", fontWeight: 600, opacity: starting ? 0.6 : 1,
                }}
              >
                {starting ? "A carregar as questões…" : "▶ Iniciar simulado"}
              </button>
            </div>
          )}
          {startError && (
            <div style={{ padding: "12px 16px", background: "rgba(255,139,159,0.12)", border: "1px solid rgba(255,139,159,0.4)", borderRadius: "8px", color: "#ff8b9f", fontSize: "13px", marginBottom: "16px" }}>
              {startError}
            </div>
          )}
        </>
      )}
      {history.length > 0 && (
        <div style={{ marginTop: "8px" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>Histórico</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxWidth: "760px" }}>
            {history.map((s, i) => {
              const pct = s.total > 0 ? Math.round((s.hits / s.total) * 100) : 0;
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px", background: "var(--surface)", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.08)", padding: "10px 14px", flexWrap: "wrap" }}>
                  <span style={{ flex: 1, minWidth: 0, color: "var(--text)", fontSize: "13px" }}>
                    <b>{s.title}</b> <span style={{ color: "var(--text-muted)", fontSize: "11px" }}>· {new Date(s.date).toLocaleDateString("pt-BR")} · {s.durationMin} min</span>
                  </span>
                  <span style={{ color: pct >= 60 ? "#3fb950" : "#ff8b8b", fontWeight: 700, fontSize: "13px" }}>{pct}%</span>
                  <span style={{ color: "var(--text-muted)", fontSize: "11px" }}>{s.hits}/{s.total}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// FlashcardDeck — flip card UI
// ═══════════════════════════════════════════════════════════════
function FlashcardDeck({ flashcards }: { flashcards: { f: string; b: string; type?: string }[] }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = flashcards[i];

  if (!card) return null;
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", padding: "16px", alignItems: "center", justifyContent: "center" }}>
      <div style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "8px" }}>
        Card {i + 1} / {flashcards.length} {flipped ? "(verso)" : "(frente)"}
      </div>
      <div
        onClick={() => setFlipped(!flipped)}
        style={{
          width: "100%", maxWidth: "500px", minHeight: "240px", padding: "24px",
          background: "linear-gradient(135deg,rgba(255,139,159,0.05),rgba(192,38,211,0.05))",
          border: "1px solid rgba(255,139,159,0.2)", borderRadius: "16px",
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          textAlign: "center", fontSize: "14px", color: "var(--text)", lineHeight: 1.6,
          whiteSpace: "pre-wrap",
        }}
      >
        {flipped ? card.b : card.f}
      </div>
      <div style={{ display: "flex", gap: "8px", marginTop: "16px" }}>
        <button
          onClick={() => { setI(Math.max(0, i - 1)); setFlipped(false); }}
          disabled={i === 0}
          style={{ ...btnStyle, opacity: i === 0 ? 0.4 : 1 }}
        >◀ Anterior</button>
        <button
          onClick={() => setFlipped(!flipped)}
          style={{ ...btnStyle, background: "rgba(255,139,159,0.12)", borderColor: "rgba(255,139,159,0.3)", color: "var(--pink)" }}
        >{flipped ? "← Verso" : "Virar →"}</button>
        <button
          onClick={() => { setI(Math.min(flashcards.length - 1, i + 1)); setFlipped(false); }}
          disabled={i >= flashcards.length - 1}
          style={{ ...btnStyle, opacity: i >= flashcards.length - 1 ? 0.4 : 1 }}
        >Próxima ▶</button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Shared UI components
// ═══════════════════════════════════════════════════════════════
function Breadcrumb({
  drive, path, onCrumb, onRoot,
}: {
  drive: Drive | null;
  path: string;
  onCrumb: (index: number) => void;
  onRoot: () => void;
}) {
  if (!drive) return null;
  const parts = path.split("/").filter(Boolean);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "4px", flexWrap: "wrap", minWidth: 0 }}>
      <button onClick={onRoot} style={{ ...btnStyle, padding: "4px 8px", fontSize: "12px" }} title="Voltar para drives">☁️ Drives</button>
      {parts.map((part, i) => (
        <span key={i} style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>/</span>
          <button
            onClick={() => onCrumb(i)}
            style={{
              ...btnStyle, padding: "4px 8px", fontSize: "12px",
              maxWidth: "160px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
            }}
            title={part}
          >
            {i === 0 ? `📁 ${drive.name}` : part}
          </button>
        </span>
      ))}
    </div>
  );
}

function Header({
  onBack, onHome, onLogout, breadcrumb, aiMode, localAiReady, onToggleAI, onManageAI,
}: {
  onBack: (() => void) | null;
  onHome: (() => void) | null;
  onLogout: () => void;
  breadcrumb: React.ReactNode;
  aiMode: "local" | "cloud" | "llama";
  localAiReady: boolean;
  onToggleAI: () => void;
  onManageAI: () => void;
}) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "10px 20px", background: "var(--surface)", borderBottom: "1px solid var(--border)",
      gap: "12px", flexWrap: "wrap",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1 }}>
        {onBack && (
          <button onClick={onBack} style={{ ...btnStyle, flexShrink: 0 }}>← Voltar</button>
        )}
        {onHome && (
          <button onClick={onHome} style={{ ...btnStyle, flexShrink: 0 }} title="Voltar à tela inicial">🏠 Home</button>
        )}
        <span style={{ color: "var(--pink)", fontWeight: 700, fontSize: "18px", flexShrink: 0, display: "flex", alignItems: "center", gap: "6px" }}>
          <img src="/meggy.png" alt="Meggy" style={{ width: "24px", height: "24px", borderRadius: "4px" }} />
          Meggy
        </span>
        {breadcrumb}
      </div>
      <div style={{ display: "flex", gap: "6px", flexShrink: 0, alignItems: "center" }}>
        <button
          onClick={onToggleAI}
          title={aiMode === "local" ? "WebLLM ativo (clique para llama.cpp)" : aiMode === "llama" ? "llama.cpp ativo (clique para nuvem)" : "IA da Nuvem ativa (clique para WebLLM)"}
          style={{
            ...modeBtnStyle,
            background: aiMode === "local" ? "linear-gradient(135deg,#ff8b9f,#c026d3)" : aiMode === "llama" ? "linear-gradient(135deg,#5ddeda,#3fb950)" : "var(--surface-2)",
            color: aiMode === "local" || aiMode === "llama" ? "#fff" : "var(--text)",
            borderColor: aiMode === "local" || aiMode === "llama" ? "transparent" : "var(--border)",
            opacity: aiMode === "local" && !localAiReady ? 0.6 : 1,
          }}
        >
          {aiMode === "local" ? "⚡ WebLLM" : aiMode === "llama" ? "🦙 llama.cpp" : "☁️ IA Nuvem"}
        </button>
        <button
          onClick={onManageAI}
          title="Gerenciar IA Local (instalar/desinstalar modelos)"
          style={{ ...modeBtnStyle, padding: "6px 10px" }}
        >
          ⚙️
        </button>
        <button onClick={onLogout} style={{ ...btnStyle, flexShrink: 0 }}>Sair</button>
      </div>
    </div>
  );
}

function DriveCard({ drive, onClick }: { drive: Drive; onClick: () => void }) {
  const icons = ["⚖️", "📚", "🎯", "🎨", "🎼", "🏆", "💪", "🧘", "⚕️", "⚖️", "🎓", "🛡️"];
  return (
    <div
      onClick={onClick}
      style={{
        background: "var(--surface)", borderRadius: "14px", padding: "24px",
        cursor: "pointer", transition: "all 0.2s", border: "2px solid transparent",
      }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--pink)"; e.currentTarget.style.background = "var(--surface-2)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "transparent"; e.currentTarget.style.background = "var(--surface)"; }}
    >
      <div style={{ fontSize: "32px", marginBottom: "8px" }}>{icons[drive.index] || "📁"}</div>
      <div style={{ color: "var(--text)", fontWeight: 600, fontSize: "15px", wordBreak: "break-word", lineHeight: 1.3 }}>{drive.name}</div>
    </div>
  );
}

function FileCard({ file, onClick, download, onDownload, onCancelDownload }: {
  file: FileItem;
  onClick: () => void;
  // ★ v1.9.11: estado do download offline desta aula (só vídeo/áudio).
  download?: DownloadState;
  onDownload?: () => void;
  onCancelDownload?: () => void;
}) {
  const isFolder = file.mime_type === "application/vnd.google-apps.folder";
  const isVideo = file.mime_type.startsWith("video/") || file.name.endsWith(".mp4");
  const isAudio = file.mime_type.startsWith("audio/") || file.name.endsWith(".mp3") || file.name.endsWith(".m4a");
  const icon = isFolder ? "📁" : isVideo ? "🎬" : isAudio ? "🎵" : "📄";
  const sizeStr = file.size > 0 ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : "";
  const dlPct = download && download.total > 0 ? Math.round((download.received / download.total) * 100) : 0;

  return (
    <div
      onClick={onClick}
      style={{
        background: "var(--surface)", borderRadius: "14px", padding: "14px",
        display: "flex", alignItems: "center", gap: "12px",
        cursor: "pointer", transition: "all 0.2s", border: "2px solid transparent",
      }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--pink)"; e.currentTarget.style.background = "var(--surface-2)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "transparent"; e.currentTarget.style.background = "var(--surface)"; }}
    >
      <div style={{
        width: "48px", height: "48px", borderRadius: "10px", flexShrink: 0,
        background: "linear-gradient(135deg, rgba(255,139,159,0.15), rgba(192,38,211,0.15))",
        display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px",
      }}>{icon}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ color: "var(--text)", fontWeight: 600, fontSize: "14px", wordBreak: "break-word", lineHeight: 1.3 }}>{file.name}</div>
        {sizeStr && <div style={{ color: "var(--text-muted)", fontSize: "12px" }}>{sizeStr}</div>}
        {isFolder && <div style={{ color: "var(--teal)", fontSize: "11px", marginTop: "2px" }}>Abrir pasta →</div>}
        {(isVideo || isAudio) && <div style={{ color: "var(--teal)", fontSize: "11px", marginTop: "2px" }}>▶ Reproduzir</div>}
      </div>
      {(isVideo || isAudio) && onDownload && (
        <div style={{ flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
          {download?.status === "done" ? (
            <span style={{ fontSize: "11px", color: "var(--teal)", fontWeight: 600 }}>✓ Baixado</span>
          ) : download?.status === "downloading" ? (
            <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "56px", height: "6px", background: "rgba(255,255,255,0.12)", borderRadius: "999px", overflow: "hidden" }}>
                <span style={{ display: "block", height: "100%", width: `${dlPct}%`, background: "var(--pink)" }} />
              </span>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{download.total > 0 ? `${dlPct}%` : "…"}</span>
              <button
                onClick={(e) => { e.stopPropagation(); onCancelDownload?.(); }}
                title="Cancelar download"
                style={{ background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "13px", padding: "2px 4px" }}
              >✕</button>
            </span>
          ) : (
            <button
              onClick={(e) => { e.stopPropagation(); onDownload(); }}
              title={download?.status === "error" ? "O último download falhou — tocar para tentar de novo" : "Baixar a aula para ver offline"}
              style={{ ...modeBtnStyle, fontSize: "12px", padding: "4px 10px" }}
            >
              {download?.status === "error" ? "⚠ Tentar de novo" : "⬇ Baixar"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Button styles ───
const btnStyle: React.CSSProperties = {
  padding: "8px 16px", background: "var(--surface-2)", color: "var(--text)",
  border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer", fontSize: "14px",
};

const modeBtnStyle: React.CSSProperties = {
  padding: "6px 12px", background: "var(--surface-2)", color: "var(--text)",
  border: "1px solid var(--border)", borderRadius: "999px", cursor: "pointer",
  fontSize: "13px", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: "6px",
};

function tabStyle(active: boolean): React.CSSProperties {
  return {
    display: "inline-flex", alignItems: "center", gap: "6px",
    padding: "7px 12px",
    background: active ? "#1f6feb" : "rgba(255,255,255,0.06)",
    border: `1px solid ${active ? "#1f6feb" : "rgba(255,255,255,0.12)"}`,
    borderRadius: "999px", cursor: "pointer",
    fontSize: "13px", fontWeight: 500,
    color: active ? "#fff" : "#c9d1d9",
    fontFamily: "inherit", transition: "all 0.15s", whiteSpace: "nowrap",
  };
}

function isaTabStyle(active: boolean): React.CSSProperties {
  return {
    display: "inline-flex", alignItems: "center", gap: "6px",
    padding: "7px 12px",
    background: active ? "#7c4dff" : "rgba(124,77,255,0.08)",
    border: `1px solid ${active ? "#7c4dff" : "rgba(124,77,255,0.2)"}`,
    borderRadius: "999px", cursor: "pointer",
    fontSize: "13px", fontWeight: 500,
    color: active ? "#fff" : "#a78bfa",
    fontFamily: "inherit", transition: "all 0.15s", whiteSpace: "nowrap",
  };
}
