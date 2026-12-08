// ═══════════════════════════════════════════════════════════════
// API wrapper — Tauri invoke helpers
// ═══════════════════════════════════════════════════════════════

import { invoke } from "@tauri-apps/api/core";

export async function login(username: string, password: string) {
  return invoke<{ ok: boolean; error: string | null }>("login", { username, password });
}

export async function getDrives() {
  return invoke<{ index: number; name: string }[]>("get_drives");
}

export async function listFolder(driveIndex: number, path?: string) {
  return invoke<{
    name: string; mime_type: string; id: string; link: string | null; size: number;
  }[]>("list_folder", { driveIndex, path: path ?? null });
}

export async function getCourseLessons(coursePath: string) {
  return invoke<any>("get_course_lessons", { coursePath });
}

export async function getCoursesList() {
  return invoke<any>("get_courses_list");
}

export async function aiChat(message: string) {
  return invoke<string>("ai_chat", { message });
}

export async function aiCoach() {
  return invoke<any>("ai_coach");
}

export async function aiStatus() {
  return invoke<any>("ai_status");
}

export async function getD1Status() {
  return invoke<any>("get_d1_status");
}

export async function scanCourse(coursePath: string) {
  return invoke<any>("scan_course", { coursePath });
}

export async function checkSession() {
  return invoke<{ logged_in: boolean }>("check_session");
}

export async function logout() {
  return invoke<boolean>("logout");
}

// ═══ v1.4.4 — Inline player support ═══

export interface IsaCache {
  cached: {
    summary?: string | null;
    questions?: unknown[] | null;
    mindmap?: string | null;
    lessonName?: string | null;
  } | null;
}

export async function aiCacheGet(key: string) {
  return invoke<IsaCache>("ai_cache_get", { key });
}

export async function aiCacheSave(
  key: string,
  data: {
    summary: string | null;
    questions: unknown[] | null;
    mindmap: string | null;
    lessonName: string;
  },
) {
  return invoke<boolean>("ai_cache_save", {
    key,
    summary: data.summary,
    questions: data.questions,
    mindmap: data.mindmap,
    lessonName: data.lessonName,
  });
}

export async function aiGenerate(message: string, kind?: string) {
  return invoke<string>("ai_generate", { message, kind: kind ?? null });
}

export async function fetchText(url: string) {
  return invoke<string>("fetch_text", { url });
}

// ═══ v1.9.12 — Simulados: GET autenticado p/ as rotas do banco ═══
// O fetch_text não manda o cookie de sessão; o bank_get manda (Rust)
// e só aceita os 3 prefixos do banco. Devolve o JSON já parseado.
export async function bankGet(path: string) {
  return invoke<Record<string, unknown>>("bank_get", { path });
}

// ═══ v1.9.14 — Mapa Mental (rotas do worker, via Rust com sessão) ═══

export async function mindmapGet(path: string) {
  return invoke<Record<string, any>>("mindmap_request", { method: "GET", path, body: null });
}

export async function mindmapPost(path: string, body: Record<string, unknown>) {
  return invoke<Record<string, any>>("mindmap_request", { method: "POST", path, body });
}

// ═══ v1.9.18 — Plano de Estudos (rotas do worker, via Rust com sessão) ═══

export async function planGet(path: string) {
  return invoke<Record<string, any>>("plan_request", { method: "GET", path, body: null });
}

export async function planPost(path: string, body: Record<string, unknown>) {
  return invoke<Record<string, any>>("plan_request", { method: "POST", path, body });
}

export async function planDelete(path: string) {
  return invoke<Record<string, any>>("plan_request", { method: "DELETE", path, body: null });
}

export async function extractPdfText(url: string) {
  return invoke<string>("extract_pdf_text", { url });
}

export async function downloadToTemp(url: string) {
  return invoke<string>("download_to_temp", { url });
}

export async function saveUserState(data: Record<string, unknown>) {
  return invoke<boolean>("save_user_state", { data });
}

export async function getUserState() {
  return invoke<Record<string, unknown>>("get_user_state");
}

// ═══ v1.9.11 — Download offline de aulas ═══

export interface DownloadProgressEvent {
  lesson_path: string;
  received: number;
  total: number;
  done: boolean;
  path: string | null;
  cancelled?: boolean;
  error?: string;
}

export interface DownloadStatusResult {
  downloaded: boolean;
  path: string | null;
  size: number;
}

export async function downloadLesson(url: string, lessonPath: string, fileName: string) {
  return invoke<boolean>("download_lesson", { url, lessonPath, fileName });
}

export async function downloadStatus(lessonPath: string) {
  return invoke<DownloadStatusResult>("download_status", { lessonPath });
}

export async function cancelDownload(lessonPath: string) {
  return invoke<boolean>("cancel_download", { lessonPath });
}

export async function deleteDownload(lessonPath: string) {
  return invoke<boolean>("delete_download", { lessonPath });
}

export async function getDownloadWifiOnly() {
  return invoke<boolean>("get_download_wifi_only");
}

export async function setDownloadWifiOnly(value: boolean) {
  return invoke<boolean>("set_download_wifi_only", { value });
}
