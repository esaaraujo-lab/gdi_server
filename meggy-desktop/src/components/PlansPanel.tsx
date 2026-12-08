// ═══ v1.9.18 — Plano de Estudos (desktop) ═══
// O mesmo plano do site, gerado pelo servidor (educa): a Meggy lê o
// edital (link), cruza com o perfil da banca/do exame e devolve o
// cronograma dia a dia. Nada é gerado nem guardado localmente — criar,
// listar, abrir e apagar passam pelas rotas /api/plans do worker, por
// isso o plano aparece igual na web e nas outras apps.
// Inclui "Gerar PDF": vista formatada para impressão (fundo claro,
// uma página por secção) via window.print() da webview.

import { useEffect, useState } from "react";
import { planGet, planPost, planDelete } from "../lib/api";

type PlanSession = { disciplina: string; topico: string; minutos: number; tipo: string; parte?: boolean };
type PlanDay = { day: number; date: string; minutos: number; sessions: PlanSession[] };
type PlanDisc = { nome: string; incidencia: string; horas: number; pct: number; topicos: number; fromEdital?: boolean };
type PlanDoc = {
  name?: string;
  summary?: { disciplines?: PlanDisc[]; totalDays?: number; totalHours?: number; dailyHours?: number; startDate?: string; endDate?: string };
  days?: PlanDay[];
};
type PlanRow = {
  id: string; name: string; banca: string; exam_date?: string; daily_hours?: number;
  total_days?: number; origin?: string; edital_source?: string; plan?: string; created_at?: number;
};

const BANCAS = ["FGV", "Cebraspe", "FCC", "Vunesp", "IBFC", "Cesgranrio", "Quadrix", "Outra"];

function fmtDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso + "T12:00:00");
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString("pt-BR");
}

export default function PlansPanel({ onSessionExpired }: { onSessionExpired: () => void }) {
  const [rows, setRows] = useState<PlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<{ row?: PlanRow; doc: PlanDoc; note?: string } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [generating, setGenerating] = useState(false);
  // formulário
  const [fName, setFName] = useState("");
  const [fBanca, setFBanca] = useState("FGV");
  const [fTipo, setFTipo] = useState("concurso");
  const [fUrl, setFUrl] = useState("");
  const [fDays, setFDays] = useState(60);
  const [fHours, setFHours] = useState(2);

  async function load() {
    setLoading(true);
    try {
      const d = await planGet("/api/plans/list");
      if (d && d.ok) { setRows((d.plans || []) as PlanRow[]); setError(""); }
      else setError((d && d.error) || "Não foi possível carregar os planos.");
    } catch (e: any) {
      if (String(e).includes("AUTH:401")) { onSessionExpired(); return; }
      setError("Não foi possível carregar os planos.");
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  // ★ v1.9.21: antes o openRow lia o plano dos metadados da lista
  // (row.plan), que não traziam o plano completo — o plano abria
  // vazio ("0 dias · h/dia", sem disciplinas). O servidor .131 já
  // inclui o plano na lista, mas a leitura correcta é o detalhe:
  // GET /api/plans/:id devolve {ok:true, plan} completo (lê D1,
  // journal e snapshot). O plano da lista fica só como fallback.
  async function openRow(row: PlanRow) {
    setError("");
    try {
      const d = await planGet("/api/plans/" + encodeURIComponent(row.id));
      if (d && d.ok && d.plan) { setSelected({ row, doc: d.plan as PlanDoc }); return; }
    } catch (e: any) {
      if (String(e).includes("AUTH:401")) { onSessionExpired(); return; }
      // Cai para o plano da lista (a .131 já o inclui completo).
    }
    try {
      const doc = JSON.parse(row.plan || "{}") as PlanDoc;
      if (!doc || (!doc.days && !doc.summary)) { setError("Este plano está vazio."); return; }
      setSelected({ row, doc });
    } catch (_) {
      setError("Este plano está ilegível.");
    }
  }

  async function generate() {
    if (!fName.trim()) { setError("Dá um nome ao concurso/exame."); return; }
    setGenerating(true); setError("");
    try {
      const body: Record<string, unknown> = {
        name: fName.trim(), banca: fBanca, concursoType: fTipo,
        totalDays: Math.max(7, Math.min(180, Number(fDays) || 60)),
        dailyHours: Math.max(0.5, Math.min(12, Number(fHours) || 2)),
        useAi: true,
      };
      if (fUrl.trim()) body.edital = { url: fUrl.trim() };
      const d = await planPost("/api/plans/generate", body);
      if (!d || !d.ok) { setError((d && d.error) || "A Meggy não conseguiu gerar o plano agora."); setGenerating(false); return; }
      const doc: PlanDoc = { name: fName.trim(), summary: d.summary, days: d.days };
      setSelected({ doc, note: d.editalNote || "" });
      setShowForm(false);
      load();
    } catch (e: any) {
      if (String(e).includes("AUTH:401")) { onSessionExpired(); return; }
      setError("A Meggy não conseguiu gerar o plano agora. Tenta de novo.");
    }
    setGenerating(false);
  }

  async function remove(row: PlanRow) {
    try {
      // ★ v1.9.21: antes um delete falhado sem throw limpava a selecção na
      // mesma e o load seguinte repunha a linha — o plano parecia apagado
      // e reaparecia. Agora só sai da vista quando o servidor confirma.
      const d = await planDelete("/api/plans/" + encodeURIComponent(row.id));
      if (d && d.ok === false) { setError((d && d.error) || "Não foi possível apagar o plano."); return; }
      setSelected(null);
      load();
    } catch (e: any) {
      if (String(e).includes("AUTH:401")) { onSessionExpired(); return; }
      setError("Não foi possível apagar o plano.");
    }
  }

  function printPlan() {
    // A vista de impressão (#plan-print) está sempre renderizada quando
    // há um plano aberto; o CSS @media print mostra só ela, em claro.
    setTimeout(() => { try { window.print(); } catch (_) { /* webview sem impressão: a vista formatada fica no ecrã */ } }, 60);
  }

  const inputStyle: React.CSSProperties = {
    background: "var(--surface)", border: "1px solid rgba(255,255,255,0.14)", borderRadius: "10px",
    color: "var(--text)", padding: "10px 12px", fontSize: "14px", width: "100%",
  };
  const labelStyle: React.CSSProperties = { display: "block", fontSize: "12px", color: "var(--text-muted)", marginBottom: "6px", fontWeight: 600 };

  // ─── Vista de um plano ───
  if (selected) {
    const doc = selected.doc;
    const sum = doc.summary || {};
    const discs = sum.disciplines || [];
    const days = doc.days || [];
    const title = (selected.row && selected.row.name) || doc.name || "Plano de estudos";
    return (
      <div style={{ maxWidth: "860px", margin: "0 auto" }}>
        <style>{`@media print { body * { visibility: hidden !important; } #plan-print, #plan-print * { visibility: visible !important; } #plan-print { position: absolute; inset: 0; display: block !important; } }`}</style>
        <button onClick={() => setSelected(null)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "14px", marginBottom: "12px" }}>← Os meus planos</button>
        <h1 style={{ fontSize: "22px", fontWeight: 800, color: "var(--text)", margin: "0 0 4px" }}>📅 {title}</h1>
        <p style={{ color: "var(--text-muted)", fontSize: "13px", margin: "0 0 16px" }}>
          {(selected.row && selected.row.banca) || ""} · {sum.totalDays || days.length} dias · {sum.dailyHours || ""}h/dia · {sum.totalHours || ""}h no total
          {sum.startDate ? ` · ${fmtDate(sum.startDate)} → ${fmtDate(sum.endDate)}` : ""}
        </p>
        {selected.note && <p style={{ fontSize: "13px", color: "var(--text)", background: "var(--surface)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "10px", padding: "10px 12px" }}>{selected.note}</p>}
        <div style={{ display: "flex", gap: "10px", margin: "14px 0 20px" }}>
          <button onClick={printPlan} style={{ background: "#ffc400", color: "#1a1a1a", border: "none", borderRadius: "10px", padding: "10px 16px", fontWeight: 700, cursor: "pointer", fontSize: "14px" }}>🖨️ Gerar PDF</button>
          {selected.row && <button onClick={() => remove(selected.row!)} style={{ background: "none", color: "#ff8a80", border: "1px solid rgba(255,138,128,0.4)", borderRadius: "10px", padding: "10px 16px", cursor: "pointer", fontSize: "14px" }}>Apagar plano</button>}
        </div>

        <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--text)", margin: "18px 0 10px" }}>Disciplinas por peso</h2>
        <div style={{ display: "grid", gap: "8px" }}>
          {discs.map((d, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", background: "var(--surface)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "10px", padding: "10px 14px" }}>
              <span style={{ color: "var(--text)", fontSize: "14px", fontWeight: 600 }}>{i + 1}. {d.nome} <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>· {d.incidencia}</span></span>
              <span style={{ color: "var(--text-muted)", fontSize: "13px" }}>{d.horas}h · {d.pct}%</span>
            </div>
          ))}
        </div>

        <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--text)", margin: "22px 0 10px" }}>Dia a dia</h2>
        <div style={{ display: "grid", gap: "10px" }}>
          {days.map((day) => (
            <div key={day.day} style={{ background: "var(--surface)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "10px", padding: "12px 14px" }}>
              <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--text)", marginBottom: "6px" }}>Dia {day.day} · {fmtDate(day.date)} · {day.minutos} min</div>
              {day.sessions.map((s, j) => (
                <div key={j} style={{ fontSize: "13px", color: "var(--text-muted)", padding: "2px 0" }}>
                  {s.tipo === "revisao" ? "🔁" : "📚"} <span style={{ color: "var(--text)" }}>{s.disciplina}</span> — {s.topico} ({s.minutos} min)
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Vista de impressão (PDF): fundo claro, formatada p/ papel */}
        <div id="plan-print" style={{ display: "none", color: "#111", background: "#fff", fontFamily: "Georgia, serif", padding: "24px" }}>
          <h1 style={{ fontSize: "20px", margin: "0 0 4px" }}>Plano de Estudos — {title}</h1>
          <p style={{ fontSize: "12px", color: "#444", margin: "0 0 14px" }}>{sum.totalDays || days.length} dias · {sum.dailyHours || ""}h/dia · {sum.totalHours || ""}h no total{sum.startDate ? ` · ${fmtDate(sum.startDate)} → ${fmtDate(sum.endDate)}` : ""}</p>
          <h2 style={{ fontSize: "15px", margin: "14px 0 6px" }}>Disciplinas por peso</h2>
          {discs.map((d, i) => (
            <p key={i} style={{ fontSize: "12.5px", margin: "2px 0" }}>{i + 1}. {d.nome} — {d.incidencia} · {d.horas}h ({d.pct}%)</p>
          ))}
          <h2 style={{ fontSize: "15px", margin: "16px 0 6px" }}>Dia a dia</h2>
          {days.map((day) => (
            <div key={day.day} style={{ marginBottom: "8px" }}>
              <p style={{ fontSize: "12.5px", fontWeight: 700, margin: "0 0 2px" }}>Dia {day.day} · {fmtDate(day.date)} · {day.minutos} min</p>
              {day.sessions.map((s, j) => (
                <p key={j} style={{ fontSize: "12.5px", margin: "1px 0 1px 14px" }}>{s.tipo === "revisao" ? "Revisão" : "Estudo"}: {s.disciplina} — {s.topico} ({s.minutos} min)</p>
              ))}
            </div>
          ))}
          <p style={{ fontSize: "11px", color: "#666", marginTop: "16px" }}>Gerado pela Meggy a partir do edital, cruzado com o que mais cai na banca.</p>
        </div>
      </div>
    );
  }

  // ─── Lista + formulário ───
  return (
    <div style={{ maxWidth: "860px", margin: "0 auto" }}>
      <h1 style={{ fontSize: "22px", fontWeight: 800, color: "var(--text)", margin: "0 0 6px" }}>📅 Plano de Estudos</h1>
      <p style={{ color: "var(--text-muted)", fontSize: "14px", margin: "0 0 18px" }}>A Meggy lê o edital, cruza com o que mais cai na banca e monta o cronograma dia a dia — o mesmo plano do site, guardado na tua conta.</p>
      {error && <p style={{ color: "#ff8a80", fontSize: "14px" }}>{error}</p>}

      {!showForm && (
        <button onClick={() => setShowForm(true)} style={{ background: "#ffc400", color: "#1a1a1a", border: "none", borderRadius: "10px", padding: "12px 18px", fontWeight: 700, cursor: "pointer", fontSize: "14px", marginBottom: "20px" }}>+ Gerar novo plano</button>
      )}

      {showForm && (
        <div style={{ background: "var(--surface)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "14px", padding: "18px", marginBottom: "20px", display: "grid", gap: "14px" }}>
          <div>
            <label style={labelStyle}>Nome do concurso / exame</label>
            <input style={inputStyle} value={fName} onChange={(e) => setFName(e.target.value)} placeholder="Ex.: 48º Exame de Ordem Unificado" />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={labelStyle}>Banca</label>
              <select style={inputStyle} value={fBanca} onChange={(e) => setFBanca(e.target.value)}>
                {BANCAS.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Tipo</label>
              <select style={inputStyle} value={fTipo} onChange={(e) => setFTipo(e.target.value)}>
                <option value="concurso">Concurso</option>
                <option value="oab">OAB (Exame de Ordem)</option>
                <option value="enam">ENAM (Magistratura)</option>
              </select>
            </div>
          </div>
          <div>
            <label style={labelStyle}>Link do edital (PDF)</label>
            <input style={inputStyle} value={fUrl} onChange={(e) => setFUrl(e.target.value)} placeholder="https://…/edital.pdf" />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={labelStyle}>Dias de estudo</label>
              <input style={inputStyle} type="number" min={7} max={180} value={fDays} onChange={(e) => setFDays(Number(e.target.value))} />
            </div>
            <div>
              <label style={labelStyle}>Horas por dia</label>
              <input style={inputStyle} type="number" min={0.5} max={12} step={0.5} value={fHours} onChange={(e) => setFHours(Number(e.target.value))} />
            </div>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button onClick={generate} disabled={generating} style={{ background: "#ffc400", color: "#1a1a1a", border: "none", borderRadius: "10px", padding: "11px 18px", fontWeight: 700, cursor: generating ? "wait" : "pointer", fontSize: "14px", opacity: generating ? 0.6 : 1 }}>
              {generating ? "A Meggy está a gerar…" : "🐩 Gerar plano com a Meggy"}
            </button>
            <button onClick={() => setShowForm(false)} style={{ background: "none", color: "var(--text-muted)", border: "1px solid rgba(255,255,255,0.14)", borderRadius: "10px", padding: "11px 16px", cursor: "pointer", fontSize: "14px" }}>Cancelar</button>
          </div>
          {generating && <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>A ler o edital e a cruzar com o perfil da banca — pode demorar um minuto ou dois.</p>}
        </div>
      )}

      {loading ? (
        <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>A carregar os teus planos…</p>
      ) : rows.length === 0 ? (
        <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Ainda não tens planos. Gera o primeiro com o botão acima.</p>
      ) : (
        <div style={{ display: "grid", gap: "10px" }}>
          {rows.map((row) => (
            <div key={row.id} onClick={() => openRow(row)} style={{ background: "var(--surface)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", padding: "14px 16px", cursor: "pointer" }}>
              <div style={{ color: "var(--text)", fontSize: "15px", fontWeight: 700 }}>{row.name}</div>
              <div style={{ color: "var(--text-muted)", fontSize: "13px", marginTop: "3px" }}>
                {row.banca} · {row.total_days} dias · {row.daily_hours}h/dia{row.exam_date ? ` · prova ${fmtDate(row.exam_date)}` : ""} · {row.origin === "meggy-ai" ? "gerado pela Meggy" : "determinístico"}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
