"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  useFixedBills, useExpenses, useCreditCards,
  useCardTransactions, useSavingsGoals, useIncomeSources,
  useHousehold, useBillPayments, useCardInstallments, useDebts,
  generateAmortizationTable,
} from "@/lib/hooks/useFinances";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, Legend,
} from "recharts";
import AppLock from "@/components/AppLock";

// ─── Constants ────────────────────────────────────────────────────────────────
const MONTHS_FULL = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];

const CATS = {
  moradia:       { label:"Moradia",             color:"#6366f1" },
  consumo:       { label:"Contas de Consumo",   color:"#f59e0b" },
  mercado:       { label:"Mercado / Aliment.",  color:"#10b981" },
  saude:         { label:"Saúde",               color:"#ef4444" },
  assinaturas:   { label:"Assinaturas",         color:"#8b5cf6" },
  transporte:    { label:"Transporte",           color:"#3b82f6" },
  educacao:      { label:"Educação",            color:"#14b8a6" },
  lazer:         { label:"Lazer / Saídas",      color:"#ec4899" },
  investimentos: { label:"Investimentos",       color:"#f97316" },
  roupas:        { label:"Roupas / Compras",    color:"#94a3b8" },
};

const SPLIT_OPTS = [
  { value:"half",     label:"50/50" },
  { value:"specific", label:"Paga inteiro" },
];

const PAY_METHODS = [
  { value:"debit",  label:"Débito / Transferência" },
  { value:"cash",   label:"Dinheiro" },
  { value:"ticket", label:"Ticket Refeição/Aliment." },
];

// GOAL_ICONS removed — icon picker replaced with fixed SVG

// ─── Design ───────────────────────────────────────────────────────────────────
// Cores vêm de variáveis CSS (definidas em layout.jsx): trocam sozinhas entre Claro e Escuro
const C = {
  bg:"var(--c-bg)", header:"var(--c-header)", primary:"var(--c-primary)", pLight:"var(--c-plight)",
  success:"var(--c-success)", sLight:"var(--c-slight)", warn:"var(--c-warn)",
  danger:"var(--c-danger)", dLight:"var(--c-dlight)",
  card:"var(--c-card)", border:"var(--c-border)", muted:"var(--c-muted)", sub:"var(--c-sub)", text:"var(--c-text)",
  soft:"var(--c-soft)", sSoft:"var(--c-ssoft)", sBorder:"var(--c-sborder)",
  wSoft:"var(--c-wsoft)", wBorder:"var(--c-wborder)", wText:"var(--c-wtext)",
  dSoft:"var(--c-dsoft)", dBorder:"var(--c-dborder)", dText:"var(--c-dtext)",
  iLight:"var(--c-ilight)", iText:"var(--c-itext)", pBorder:"var(--c-pborder)", pText:"var(--c-ptext)",
  hero1:"var(--c-hero1)", hero2:"var(--c-hero2)",
  input:"var(--c-input)", panel:"var(--c-panel)", onPrimary:"var(--c-onprimary)", grad2:"var(--c-grad2)",
};

// ─── Nav Icons (Feather-style SVG) ────────────────────────────────────────────
function NavSvg({ children }) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}
const NAV_ICONS = {
  mais:        <NavSvg><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></NavSvg>,
  dashboard:   <NavSvg><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></NavSvg>,
  renda:       <NavSvg><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></NavSvg>,
  contas:      <NavSvg><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><polyline points="9 14 11 16 15 12"/></NavSvg>,
  fixas:       <NavSvg><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="2"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></NavSvg>,
  lancamentos: <NavSvg><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></NavSvg>,
  cartoes:     <NavSvg><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></NavSvg>,
  metas:       <NavSvg><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></NavSvg>,
  dividas:     <NavSvg><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></NavSvg>,
  config:      <NavSvg><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></NavSvg>,
};

// ─── UI Action Icons (SVG inline) ─────────────────────────────────────────────
function IS({ d, w=15, h=15, vb="0 0 24 24", sw=2, children }) {
  return (
    <svg width={w} height={h} viewBox={vb} fill="none" stroke="currentColor"
      strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      {d ? <path d={d}/> : children}
    </svg>
  );
}
const UI = {
  trash:   <IS><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></IS>,
  edit:    <IS><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></IS>,
  plus:    <IS sw={2.5}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></IS>,
  x:       <IS sw={2.5}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></IS>,
  check:   <IS sw={2.5}><polyline points="20 6 9 17 4 12"/></IS>,
  warn:    <IS><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></IS>,
  clock:   <IS><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></IS>,
  save:    <IS><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></IS>,
  copy:    <IS><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></IS>,
  up:      <IS w={12} h={12} sw={2.5}><polyline points="18 15 12 9 6 15"/></IS>,
  down:    <IS w={12} h={12} sw={2.5}><polyline points="6 9 12 15 18 9"/></IS>,
  play:    <IS><polygon points="5 3 19 12 5 21 5 3"/></IS>,
  pause:   <IS><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></IS>,
  user:    <IS><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></IS>,
  link:    <IS><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></IS>,
  mail:    <IS><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></IS>,
  chart:   <IS><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></IS>,
  shield:  <IS><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></IS>,
  income:  <IS><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></IS>,
  home:    <IS><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></IS>,
  balance: <IS><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></IS>,
  ticket:  <IS><path d="M2 9a3 3 0 010-6h20a3 3 0 010 6"/><path d="M2 15a3 3 0 000 6h20a3 3 0 000-6"/><line x1="2" y1="12" x2="22" y2="12"/></IS>,
  card:    <IS><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></IS>,
  target:  <IS><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></IS>,
  trending:<IS><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></IS>,
};

// Dot colorida para categorias (substitui emojis de categoria)
function CatDot({ color, size=14 }) {
  return <span style={{ display:"inline-block", width:size, height:size, borderRadius:"50%", background:color||"#94a3b8", flexShrink:0 }}/>;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const r     = (v=0)  => Math.round((Number(v)||0) * 100) / 100;
let HIDE_VALUES = false; // "ocultar valores": o Dashboard liga/desliga e todo fmt() passa a mostrar R$ ••••
const fmt   = (v=0)  => HIDE_VALUES ? "R$ ••••" : r(v).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const uid   = ()     => Math.random().toString(36).slice(2,9);
const today = ()     => new Date().toISOString().slice(0,10);

function splitShare(amount, splitType, splitMember, memberA, memberB, splitPct) {
  const a = Number(amount)||0;
  if (splitType === "half") return { [memberA]: a/2, [memberB]: a/2 };
  // Personalizado: splitPct é o % de quem está em splitMember; o outro paga o resto
  if (splitType === "percent" && (splitMember===memberA || splitMember===memberB)) {
    const mine = a * (Math.min(100, Math.max(0, Number(splitPct)||0)) / 100);
    return splitMember===memberA ? { [memberA]: mine, [memberB]: a-mine } : { [memberA]: a-mine, [memberB]: mine };
  }
  if (splitType === "specific" && splitMember)
    return { [memberA]: splitMember===memberA ? a : 0, [memberB]: splitMember===memberB ? a : 0 };
  return { [memberA]:0, [memberB]:0 };
}

function healthColor(p) { return p<=0?"#94a3b8":p<0.5?"#10b981":p<0.75?"#f59e0b":"#ef4444"; }
function healthLabel(p) { return p<=0?"Sem dados":p<0.5?"Saudável":p<0.75?"Atenção":"Crítico"; }

// ─── UI Primitives ────────────────────────────────────────────────────────────
function Card({ children, style={} }) {
  return <div style={{ background:C.card, borderRadius:18, padding:"20px 22px", boxShadow:"0 2px 10px rgba(79,70,229,.07)", border:`1px solid ${C.border}`, ...style }}>{children}</div>;
}
function STitle({ children, action }) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
      <h2 style={{ margin:0, fontSize:16, fontWeight:800, color:C.text }}>{children}</h2>
      {action}
    </div>
  );
}
const inpSt = { border:`1.5px solid ${C.border}`, borderRadius:10, padding:"10px 13px", fontSize:14, outline:"none", color:C.text, background:C.input, fontFamily:"inherit", width:"100%", boxSizing:"border-box" };
function Input(p)  { return <input {...p}  style={{...inpSt,...(p.style||{})}} />; }

/** Máscara de moeda brasileira — digita centavos, formata automaticamente.
 *  value: string numérica ("1461.37") | onChange: (stringValue) => void  */
function CurrencyInput({ value, onChange, ...props }) {
  const fmt = (v) => {
    const num = parseFloat(v);
    if (!v || isNaN(num) || num === 0) return "";
    return num.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  // aceita "75,50", "75.5", "1.234,56" (formato brasileiro)
  const parse = (txt) => {
    let t = txt;
    if (!t) return "";
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    else if ((t.match(/\./g) || []).length > 1) t = t.replace(/\./g, "");
    else if (t.includes(".")) { const [i, d] = t.split("."); if (d.length === 3) t = i + d; }
    const n = parseFloat(t);
    return isNaN(n) || n <= 0 ? "" : String(n);
  };
  const [txt, setTxt] = useState(null); // null = campo fora de edição (mostra formatado)
  const handle = (e) => {
    const raw = e.target.value.replace(/[^\d.,]/g, "").replace(/(,\d{2})\d+/, "$1");
    setTxt(raw);
    onChange(parse(raw));
  };
  return (
    <input {...props} type="text" inputMode="decimal"
      value={txt !== null ? txt : fmt(value)}
      onChange={handle}
      onFocus={e => { const n = parseFloat(value); setTxt(n > 0 ? String(n).replace(".", ",") : ""); e.target.select(); }}
      onBlur={() => setTxt(null)}
      placeholder="0,00"
      style={{...inpSt,...(props.style||{})}} />
  );
}
// Texto curto da divisão para listas
function splitText(type, member, pct, memberA, memberB) {
  if (type === "half") return "50/50";
  if (type === "percent") {
    const p = Math.min(100, Math.max(0, Number(pct)||0));
    const a = member===memberB ? 100-p : p;
    return `${memberA} ${Math.round(a)}% · ${memberB} ${Math.round(100-a)}%`;
  }
  return `${member} paga`;
}
// Remove split_pct quando a divisão não é personalizada (e garante número quando é)
function cleanSplit(row) {
  const r = { ...row };
  if (r.split_type === "percent") r.split_pct = Number(r.split_pct) || 0; else delete r.split_pct;
  return r;
}
// Seletor de divisão: 50/50, Personalizado (%) ou um só paga
function SplitPicker({ form, set, memberA, memberB, amount, showWho=true, specificLabel="Um só paga" }) {
  const t = form.split_type;
  const stored = Number(form.split_pct);
  const hasPct = form.split_pct !== "" && form.split_pct != null && !isNaN(stored);
  // % de quem está usando (memberA), mesmo se o dado foi salvo pelo parceiro
  const pctA = hasPct ? (form.split_member===memberB ? 100-stored : stored) : "";
  const onType = (v) => {
    if (v === "percent") set({ split_type:"percent", split_member:memberA, split_pct: hasPct ? String(pctA) : "50" });
    else set({ split_type:v });
  };
  const onPct = (txt) => {
    if (txt === "") { set({ split_member:memberA, split_pct:"" }); return; }
    const n = Math.min(100, Math.max(0, Number(txt)));
    set({ split_member:memberA, split_pct:String(isNaN(n)?0:n) });
  };
  const a = Number(amount)||0;
  return (
    <>
      <Field label="Divisão">
        <Select value={t} onChange={e=>onType(e.target.value)}>
          <option value="half">50/50</option>
          <option value="percent">Personalizado (%)</option>
          <option value="specific">{specificLabel}</option>
        </Select>
      </Field>
      {t==="specific"&&showWho&&(
        <Field label="Quem paga?">
          <Select value={form.split_member} onChange={e=>set({ split_member:e.target.value })}>
            <option value="">Selecione…</option>
            <option value={memberA}>{memberA}</option>
            <option value={memberB}>{memberB}</option>
          </Select>
        </Field>
      )}
      {t==="percent"&&(
        <Field label={`Parte de ${memberA} (%)`}>
          <Input type="number" min={0} max={100} step="1" placeholder="Ex: 70" value={pctA===""?"":String(pctA)} onChange={e=>onPct(e.target.value)}/>
        </Field>
      )}
      {t==="percent"&&pctA!==""&&(
        <div style={{ gridColumn:"1/-1", background:C.pLight, borderRadius:10, padding:"8px 14px", fontSize:13, color:C.primary }}>
          {memberA} {Math.round(pctA)}% · {memberB} {Math.round(100-pctA)}%
          {a>0&&` — ${fmt(a*pctA/100)} · ${fmt(a*(100-pctA)/100)}`}
        </div>
      )}
    </>
  );
}
function Select({ children, ...p }) { return <select {...p} style={{...inpSt,...(p.style||{})}}>{children}</select>; }
function Btn({ children, variant="primary", ...p }) {
  const vs = { primary:{background:C.primary,color:C.onPrimary}, ghost:{background:"transparent",color:C.primary,border:`1.5px solid ${C.primary}`}, danger:{background:C.danger,color:C.onPrimary} };
  return <button {...p} style={{ border:"none", borderRadius:10, padding:"11px 20px", fontSize:14, fontWeight:700, cursor:"pointer", fontFamily:"inherit", ...vs[variant], ...(p.style||{}) }}>{children}</button>;
}
function Field({ label, children, span }) {
  return <div style={{ display:"flex", flexDirection:"column", gap:4, ...(span?{gridColumn:`span ${span}`}:{}) }}>
    {label && <label style={{ fontSize:12, fontWeight:700, color:C.sub, textTransform:"uppercase", letterSpacing:".07em" }}>{label}</label>}
    {children}
  </div>;
}
function ProgressBar({ value, max, color=C.primary, height=8 }) {
  const p = Math.min(((value||0)/(max||1))*100,100);
  return <div style={{ background:C.border, borderRadius:999, height, overflow:"hidden" }}><div style={{ width:`${p}%`, height:"100%", background:color, borderRadius:999, transition:"width .5s" }} /></div>;
}
function Empty({ msg }) { return <p style={{ color:C.muted, textAlign:"center", padding:"28px 0", margin:0, fontSize:14 }}>{msg}</p>; }
function Badge({ children, color=C.primary }) { return <span style={{ fontSize:12, fontWeight:700, background:`color-mix(in srgb, ${color} 14%, transparent)`, color, borderRadius:20, padding:"3px 10px" }}>{children}</span>; }

// ─── CONFIRM DIALOG ───────────────────────────────────────────────────────────
function ConfirmDialog({ msg, detail, onOk, onCancel }) {
  return (
    <div onClick={onCancel}
      style={{ position:"fixed", inset:0, background:"rgba(15,15,30,.5)", zIndex:1000,
               display:"flex", alignItems:"center", justifyContent:"center", padding:"0 20px" }}>
      <div onClick={e=>e.stopPropagation()}
        style={{ background:C.card, borderRadius:20, padding:"28px 24px", maxWidth:320, width:"100%",
                 boxShadow:"0 24px 64px rgba(0,0,0,.22)", textAlign:"center" }}>
        <div style={{ width:52, height:52, borderRadius:"50%", background:C.dLight,
                      display:"flex", alignItems:"center", justifyContent:"center",
                      margin:"0 auto 14px", color:C.danger, fontSize:22 }}>{UI.trash}</div>
        <div style={{ fontSize:16, fontWeight:800, color:C.text, marginBottom:6 }}>Confirmar exclusão</div>
        <div style={{ fontSize:13, color:C.sub, marginBottom: detail ? 4 : 22 }}>{msg}</div>
        {detail && <div style={{ fontSize:12, color:C.muted, marginBottom:22 }}>{detail}</div>}
        <div style={{ display:"flex", gap:10 }}>
          <Btn variant="ghost" onClick={onCancel} style={{ flex:1 }}>Cancelar</Btn>
          <Btn onClick={onOk} style={{ flex:1, background:C.danger, borderColor:C.danger }}>Excluir</Btn>
        </div>
      </div>
    </div>
  );
}
// ─── TOUR / ONBOARDING ────────────────────────────────────────────────────────
const TOUR_STEPS = [
  { icon:"👋", tab:null,         title:"Bem-vindo ao Finanças da Casa!",       desc:"Este tour rápido vai te mostrar como usar cada seção do app. Use os botões abaixo para navegar entre os passos." },
  { icon:"📊", tab:"dashboard",  title:"Dashboard",                             desc:"Aqui você vê o resumo do mês: renda, gastos por pessoa, categorias e o fluxo dos últimos 6 meses. O ponto de partida de tudo." },
  { icon:"💰", tab:"renda",      title:"Renda",                                 desc:"Cadastre as fontes de renda de cada membro — salários CLT, freelances, bicos. Marque como recebido quando o dinheiro entrar na conta." },
  { icon:"📋", tab:"fixas",      title:"Contas Fixas",                          desc:"São as contas que chegam todo mês: aluguel, internet, streaming. Cadastre uma vez e elas ficam sempre no cálculo." },
  { icon:"🧾", tab:"lancamentos",title:"Lançamentos (Gastos Variáveis)",        desc:"Mercado, farmácia, restaurante — gastos que variam mês a mês. Registre aqui com categoria e método de pagamento." },
  { icon:"💳", tab:"cartoes",    title:"Cartões de Crédito",                    desc:"Cadastre seus cartões e registre as compras. O app calcula a fatura e te avisa o vencimento no painel de Contas." },
  { icon:"🏠", tab:"contas",     title:"Contas do Mês",                         desc:"Visão geral das contas que precisam ser pagas este mês — fixas e faturas de cartão. Marque como pago quando quitar." },
  { icon:"🎯", tab:"metas",      title:"Metas de Poupança",                     desc:"Defina objetivos financeiros com valor alvo e prazo. Registre aportes e acompanhe o progresso em tempo real." },
  { icon:"💸", tab:"dividas",    title:"Dívidas",                               desc:"Controle empréstimos e financiamentos. No modo simples, basta informar a parcela. No modo avançado, o app calcula juros e projeção de quitação." },
  { icon:"⚙️", tab:"config",    title:"Configurações",                          desc:"Altere o nome da casa, gerencie os membros e copie o código de convite para adicionar seu parceiro." },
  { icon:"✅", tab:null,         title:"Pronto! Você já sabe tudo.",            desc:"Se tiver dúvidas, acesse o tutorial novamente pelo menu lateral a qualquer momento. Boas finanças! 🚀" },
];

function TourOverlay({ onClose, setTab }) {
  const [step, setStep] = useState(0);
  const s = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;

  const next = () => {
    if (isLast) { onClose(); return; }
    const nextStep = TOUR_STEPS[step + 1];
    if (nextStep.tab) setTab(nextStep.tab);
    setStep(step + 1);
  };
  const prev = () => {
    if (step === 0) return;
    const prevStep = TOUR_STEPS[step - 1];
    if (prevStep.tab) setTab(prevStep.tab);
    setStep(step - 1);
  };

  return (
    <div style={{ position:"fixed", inset:0, zIndex:2000, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"flex-end", padding:"0 0 28px" }}>
      {/* Backdrop semitransparente */}
      <div style={{ position:"absolute", inset:0, background:"rgba(15,15,40,.65)", backdropFilter:"blur(2px)" }} />

      {/* Card do passo */}
      <div style={{ position:"relative", background:C.card, borderRadius:24, padding:"28px 24px 24px", width:"100%", maxWidth:440, margin:"0 16px",
                    boxShadow:"0 24px 64px rgba(0,0,0,.3)" }}>
        {/* Barra de progresso */}
        <div style={{ display:"flex", gap:4, marginBottom:20 }}>
          {TOUR_STEPS.map((_,i)=>(
            <div key={i} style={{ flex:1, height:4, borderRadius:4,
              background: i <= step ? C.primary : C.border,
              transition:"background .3s" }} />
          ))}
        </div>

        {/* Conteúdo */}
        <div style={{ textAlign:"center", marginBottom:24 }}>
          <div style={{ fontSize:52, lineHeight:1, marginBottom:14 }}>{s.icon}</div>
          <div style={{ fontSize:18, fontWeight:900, color:C.text, marginBottom:10 }}>{s.title}</div>
          <div style={{ fontSize:14, color:C.sub, lineHeight:1.6 }}>{s.desc}</div>
        </div>

        {/* Passo X de Y */}
        <div style={{ textAlign:"center", fontSize:12, color:C.muted, marginBottom:16 }}>
          Passo {step + 1} de {TOUR_STEPS.length}
        </div>

        {/* Botões */}
        <div style={{ display:"flex", gap:10 }}>
          {step > 0 && (
            <button onClick={prev} style={{ flex:1, padding:"12px 0", border:`1.5px solid ${C.border}`, borderRadius:12,
              fontSize:14, fontWeight:700, background:"transparent", color:C.sub, cursor:"pointer", fontFamily:"inherit" }}>
              ← Anterior
            </button>
          )}
          {step === 0 && (
            <button onClick={onClose} style={{ flex:1, padding:"12px 0", border:`1.5px solid ${C.border}`, borderRadius:12,
              fontSize:14, fontWeight:700, background:"transparent", color:C.muted, cursor:"pointer", fontFamily:"inherit" }}>
              Pular tour
            </button>
          )}
          <button onClick={next} style={{ flex: step > 0 ? 1 : 2, padding:"12px 0", border:"none", borderRadius:12,
            fontSize:14, fontWeight:800, background:C.primary, color:C.onPrimary, cursor:"pointer", fontFamily:"inherit" }}>
            {isLast ? "Começar! 🚀" : "Próximo →"}
          </button>
        </div>
      </div>
    </div>
  );
}

function useConfirm() {
  const [state, setState] = useState({ open:false, msg:"", detail:"", onOk:null });
  const ask = (msg, onOk, detail="") => setState({ open:true, msg, detail, onOk });
  const close = () => setState(s => ({ ...s, open:false }));
  const dialog = state.open
    ? <ConfirmDialog msg={state.msg} detail={state.detail} onOk={()=>{ state.onOk?.(); close(); }} onCancel={close}/>
    : null;
  return [dialog, ask];
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const router   = useRouter();
  const supabase = createClient();

  const [householdId, setHouseholdId] = useState(null);
  const [userId,      setUserId]      = useState(null);
  const [tab,         setTabState]    = useState("dashboard");
  // Cada aba tem endereço próprio (?aba=contas): o botão Voltar do navegador volta à aba anterior
  const TAB_IDS = ["dashboard","renda","contas","fixas","lancamentos","cartoes","metas","dividas","config"];
  const tabFromUrl = () => { try { const a = new URLSearchParams(window.location.search).get("aba"); return TAB_IDS.includes(a) ? a : "dashboard"; } catch(_) { return "dashboard"; } };
  const setTab = (t, opts) => {
    if (t === tab) return;
    setTabState(t);
    try {
      const url = t === "dashboard" ? "/dashboard" : `/dashboard?aba=${t}`;
      if (opts?.replace) window.history.replaceState({ aba:t }, "", url); else { window.history.pushState({ aba:t }, "", url); window.scrollTo(0, 0); }
    } catch(_) {}
  };
  useEffect(() => {
    setTabState(tabFromUrl());
    const onPop = () => setTabState(tabFromUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const [drawerOpen,  setDrawerOpen]  = useState(false);
  const [hideValues,  setHide]        = useState(false);
  HIDE_VALUES = hideValues;
  useEffect(() => { try { setHide(localStorage.getItem("fc_hide")==="1"); } catch(_) {} }, []);
  const toggleHideValues = () => setHide(h => { const n = !h; try { localStorage.setItem("fc_hide", n?"1":"0"); } catch(_) {} return n; });
  const [showTour,    setShowTour]    = useState(false);
  const [tourSeen,    setTourSeen]    = useState(null); // null = ainda não sabemos (conta)
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth());
  const [year,  setYear]  = useState(now.getFullYear());

  // Init: get session + household
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/auth"); return; }
      setUserId(user.id);
      setTourSeen(!!user.user_metadata?.tour_done);
      const { data: m } = await supabase.from("household_members").select("household_id").eq("user_id", user.id).single();
      if (!m) { router.push("/setup"); return; }
      setHouseholdId(m.household_id);
    })();
  }, []);

  // Marca o tour como visto no navegador E na conta (vale em qualquer aparelho)
  const markTourSeen = () => {
    try { localStorage.setItem("tour_done", "1"); } catch(_){}
    supabase.auth.updateUser({ data: { tour_done: true } }).catch(() => {});
  };

  // Auto-exibir tour só na primeira visita. Já marca como visto ao abrir,
  // assim fechar o app no meio do tour não faz ele voltar sempre.
  useEffect(() => {
    if (!userId || tourSeen === null) return;
    let local = false;
    try { local = !!localStorage.getItem("tour_done"); } catch(_){}
    if (!local && !tourSeen) { setShowTour(true); markTourSeen(); }
  }, [userId, tourSeen]);

  const { household, members, refresh: refreshHousehold } = useHousehold(householdId);

  // Coloca o usuário logado sempre como "memberA" (exibido primeiro)
  const me      = members.find(m => m.user_id === userId);
  const partner = members.find(m => m.user_id !== userId);
  const memberA = me?.display_name      || members[0]?.display_name || "Membro A";
  const memberB = partner?.display_name || members[1]?.display_name || "Membro B";

  const bills   = useFixedBills(householdId);
  const exps    = useExpenses(householdId);
  const cards   = useCreditCards(householdId);
  const txs     = useCardTransactions(householdId);
  const goals   = useSavingsGoals(householdId);
  const income    = useIncomeSources(householdId);
  const billPay   = useBillPayments(householdId);
  const instHook  = useCardInstallments(householdId);
  const debtHook  = useDebts(householdId);

  const loading = !householdId || bills.loading || income.loading;

  // ── Monthly numbers ────────────────────────────────────────────────────────
  const active  = bills.data.filter(b=>b.active!==false);
  const mExp    = exps.data.filter(e=>e.year===year&&e.month===month);
  const mTxs    = txs.data.filter(t=>t.year===year&&t.month===month);
  const mInc    = income.data.filter(s=>s.year===year&&s.month===month);
  const mInst   = instHook.forMonth(month, year); // parcelas do mês

  // Renda recebida e pendente por membro
  const salA = income.receivedTotal(memberA, month, year);
  const salB = income.receivedTotal(memberB, month, year);
  // fallback: usa esperado enquanto CLT ainda não chegou
  const salAeff = salA || income.pendingTotal(memberA, month, year);
  const salBeff = salB || income.pendingTotal(memberB, month, year);

  const sh = (row) => splitShare(row.amount, row.split_type, row.split_member, memberA, memberB, row.split_pct);

  // ── Fonte única da despesa do mês ──────────────────────────────────────────
  // Contas fixas: valor de Contas a Pagar (real se pago, previsto se pendente);
  // se o mês ainda não tem registro, usa o valor do cadastro.
  const normName = (x) => String(x||"").trim().toLowerCase();
  const fixedForMonth = (m, y) => {
    const rows = billPay.data.filter(r => r.source_type==="fixed_bill" && r.month===m && r.year===y);
    const bySource = new Map(rows.map(r => [r.source_id, r]));
    return bills.data
      .filter(b => b.active!==false || (bySource.get(b.id) && bySource.get(b.id).status!=="pending"))
      .map(b => { const r = bySource.get(b.id); return { bill:b, amount: r ? Number(r.amount||0) : Number(b.amount||0) }; });
  };
  // Dívida com o mesmo nome de uma conta fixa não é contada duas vezes
  const debtsCounted = debtHook.debts.data.filter(d => d.active && !active.some(b => normName(b.name)===normName(d.name)));
  const monthBreakdown = (m, y) => {
    const fixed = fixedForMonth(m, y).reduce((t,x)=>t+x.amount, 0);
    const debts = debtsCounted.reduce((t,d)=>t+Number(d.monthly_payment||0), 0);
    const varD  = exps.data.filter(e=>e.month===m && e.year===y && e.pay_method!=="ticket").reduce((t,e)=>t+Number(e.amount||0), 0);
    const cardD = txs.data.filter(t=>t.month===m && t.year===y).reduce((t,x)=>t+Number(x.amount||0), 0)
                + instHook.forMonth(m, y).reduce((t,i)=>t+Number(i.amount||0), 0);
    return { fixed, debts, varD, cardD, total: fixed+debts+varD+cardD };
  };
  const mb = monthBreakdown(month, year);

  let fixA=0, fixB=0, varA=0, varB=0, cardA=0, cardB=0, ticket=0;
  fixedForMonth(month, year).forEach(({bill, amount})=>{ const s=splitShare(amount, bill.split_type, bill.split_member, memberA, memberB, bill.split_pct); fixA+=s[memberA]||0; fixB+=s[memberB]||0; });
  // Parcelas mensais de dívidas entram como custo fixo
  debtsCounted.forEach(d=>{
    const pmt=Number(d.monthly_payment||0);
    if(d.split_type==="half"){ fixA+=pmt/2; fixB+=pmt/2; }
    else if(d.split_type==="percent"){ const sp=splitShare(pmt,"percent",d.split_member,memberA,memberB,d.split_pct); fixA+=sp[memberA]||0; fixB+=sp[memberB]||0; }
    else if(d.member_name===memberA) fixA+=pmt;
    else fixB+=pmt;
  });
  mExp.forEach(e=>{ if(e.pay_method==="ticket"){ticket+=Number(e.amount);return;} const s=sh(e); varA+=s[memberA]||0; varB+=s[memberB]||0; });
  mTxs.forEach(t=>{ const s=sh(t); cardA+=s[memberA]||0; cardB+=s[memberB]||0; });
  // Parcelas do mês também entram na conta do cartão
  mInst.forEach(i=>{ const s=splitShare(i.amount, i.plan?.split_type||"half", i.plan?.split_member, memberA, memberB, i.plan?.split_pct); cardA+=s[memberA]||0; cardB+=s[memberB]||0; });

  const totA = fixA+varA+cardA, totB = fixB+varB+cardB;
  const pctA = salAeff>0 ? totA/salAeff : 0;
  const pctB = salBeff>0 ? totB/salBeff : 0;

  const catMap = {};
  active.forEach(b=>{ catMap[b.category]=(catMap[b.category]||0)+Number(b.amount); });
  mExp.forEach(e=>{  if(e.pay_method!=="ticket") catMap[e.category]=(catMap[e.category]||0)+Number(e.amount); });
  mTxs.forEach(t=>{ catMap[t.category]=(catMap[t.category]||0)+Number(t.amount); });
  const catData = Object.entries(catMap).map(([k,v])=>({name:CATS[k]?.label||k,value:v,color:CATS[k]?.color||"#999"}));

  const navMonth = d => {
    if(d===-1){ if(month===0){setMonth(11);setYear(y=>y-1);}else setMonth(m=>m-1); }
    else      { if(month===11){setMonth(0);setYear(y=>y+1);}else setMonth(m=>m+1); }
  };

  const logout = async () => { await supabase.auth.signOut(); router.push("/auth"); };

  if (loading) return (
    <div style={{ display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",background:C.bg,flexDirection:"column",gap:12 }}>
      <div style={{ display:"flex", justifyContent:"center", color:"rgba(255,255,255,.8)" }}><IS w={36} h={36} sw={1.5}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></IS></div>
      <p style={{ color:C.primary,fontWeight:700,fontSize:16,margin:0 }}>Carregando…</p>
    </div>
  );

  const TABS = [
    { id:"dashboard",   icon: NAV_ICONS.dashboard,   label:"Início"         },
    { id:"renda",       icon: NAV_ICONS.renda,       label:"Renda"          },
    { id:"contas",      icon: NAV_ICONS.contas,      label:"Contas a Pagar" },
    { id:"fixas",       icon: NAV_ICONS.fixas,       label:"Contas Fixas"   },
    { id:"lancamentos", icon: NAV_ICONS.lancamentos, label:"Gastos"         },
    { id:"cartoes",     icon: NAV_ICONS.cartoes,     label:"Cartões"        },
    { id:"metas",       icon: NAV_ICONS.metas,       label:"Metas"          },
    { id:"dividas",     icon: NAV_ICONS.dividas,     label:"Dívidas"        },
    { id:"config",      icon: NAV_ICONS.config,      label:"Configurações"  },
  ];

  const shared = {
    memberA, memberB, householdId, month, year,
    mExp, mTxs, mInc, mInst, active, sh,
    bills, exps, cards, txs, goals, income, billPay, instHook, debtHook,
    salA, salB, salAeff, salBeff,
    fixA, fixB, varA, varB, cardA, cardB,
    totA, totB, pctA, pctB, ticket, catData,
    mb, monthBreakdown,
    hide:hideValues, toggleHide:toggleHideValues,
    setTab,
    mode: household?.mode || "split",
  };

  return (
    <AppLock>
    <div style={{ fontFamily:"var(--font-inter),'Inter',system-ui,sans-serif", fontVariantNumeric:"tabular-nums", background:C.bg, minHeight:"100vh", color:C.text }}>

      {/* ── SIDE DRAWER ── */}
      <NavDrawer
        open={drawerOpen} onClose={()=>setDrawerOpen(false)}
        tab={tab} setTab={setTab} tabs={TABS}
        household={household} memberA={memberA} memberB={memberB}
        me={me} onLogout={logout}
        onTour={() => { setShowTour(true); setDrawerOpen(false); }}
      />

      {/* ── TOUR ── */}
      {showTour && (
        <TourOverlay
          setTab={(t)=>setTab(t,{replace:true})}
          onClose={() => {
            setShowTour(false);
            markTourSeen();
          }}
        />
      )}

      {/* ── HEADER ── */}
      <div style={{ background:C.header, color:"#fff", padding:"14px 16px" }}>
        <div style={{ maxWidth:960, margin:"0 auto", display:"flex", justifyContent:"space-between", alignItems:"center", gap:10 }}>
          {/* Hamburger + logo */}
          <div style={{ display:"flex", alignItems:"center", gap:8, minWidth:0 }}>
            <button onClick={()=>setDrawerOpen(true)} style={{ background:"rgba(255,255,255,.15)", border:"none", borderRadius:10, width:40, height:40, color:"#fff", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:5, flexShrink:0 }}>
              {[0,1,2].map(i=><div key={i} style={{ width:18, height:2, background:"#fff", borderRadius:2 }}/>)}
            </button>
            <button onClick={toggleHideValues} aria-label={hideValues?"Mostrar valores":"Ocultar valores"} style={{ background:"rgba(255,255,255,.15)", border:"none", borderRadius:10, width:40, height:40, color:"#fff", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                {hideValues
                  ? <><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></>
                  : <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>}
              </svg>
            </button>
            <div style={{ minWidth:0 }}>
              <div style={{ fontWeight:900, fontSize:16, lineHeight:1.2, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{household?.name || "Finanças da Casa"}</div>
              <div style={{ opacity:.6, fontSize:12, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{memberA} & {memberB}</div>
            </div>
          </div>
          {/* Navegador de mês */}
          <div style={{ display:"flex", alignItems:"center", gap:6, background:"rgba(255,255,255,.13)", borderRadius:12, padding:"7px 12px" }}>
            <button onClick={()=>navMonth(-1)} style={{ background:"none", border:"none", color:"#fff", fontSize:20, cursor:"pointer", lineHeight:1, padding:"12px 14px", margin:"-12px -8px" }} aria-label="Mês anterior">‹</button>
            <span style={{ fontWeight:700, fontSize:13, minWidth:96, textAlign:"center", whiteSpace:"nowrap" }}>{MONTHS_FULL[month]} {year}</span>
            <button onClick={()=>navMonth( 1)} style={{ background:"none", border:"none", color:"#fff", fontSize:20, cursor:"pointer", lineHeight:1, padding:"12px 14px", margin:"-12px -8px" }} aria-label="Próximo mês">›</button>
          </div>
        </div>
      </div>

      {/* ── CONTENT ── */}
      <div className="fc-content" style={{ maxWidth:960, margin:"0 auto", padding:"18px 14px 32px" }}>
        {tab==="dashboard"    && <DashTab    {...shared} />}
        {tab==="renda"        && <RendaTab   {...shared} />}
        {tab==="contas"       && <ContasTab  {...shared} mTxs={shared.mTxs} mInst={shared.mInst} />}
        {tab==="fixas"        && <FixasTab   {...shared} />}
        {tab==="lancamentos"  && <LancTab    {...shared} />}
        {tab==="cartoes"      && <CartoesTab {...shared} />}
        {tab==="metas"        && <MetasTab   {...shared} />}
        {tab==="dividas"      && <DiviTab    {...shared} />}
        {tab==="config"       && <ConfigTab  {...shared} household={household} members={members} supabase={supabase} onHouseholdChange={refreshHousehold} />}
      </div>

      {/* ── BARRA DE ABAS (celular) ── */}
      <nav className="fc-bottombar" aria-label="Navegação principal" style={{ position:"fixed", left:0, right:0, bottom:0, zIndex:250, background:C.card, borderTop:`1px solid ${C.border}`, paddingBottom:"env(safe-area-inset-bottom)" }}>
        {[["dashboard","Início",NAV_ICONS.dashboard],["contas","Contas",NAV_ICONS.contas],["cartoes","Cartões",NAV_ICONS.cartoes]].map(([id,l,ic])=>(
          <button key={id} onClick={()=>setTab(id)} aria-current={tab===id?"page":undefined} style={{ flex:1, minHeight:58, border:"none", background:"transparent", cursor:"pointer", fontFamily:"inherit", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:3, fontSize:12, fontWeight:tab===id?800:500, color:tab===id?C.primary:C.sub, WebkitTapHighlightColor:"transparent" }}>
            {ic}{l}
          </button>
        ))}
        <button onClick={()=>setDrawerOpen(true)} style={{ flex:1, minHeight:58, border:"none", background:"transparent", cursor:"pointer", fontFamily:"inherit", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:3, fontSize:12, fontWeight:["dashboard","contas","cartoes"].includes(tab)?500:800, color:["dashboard","contas","cartoes"].includes(tab)?C.sub:C.primary, WebkitTapHighlightColor:"transparent" }}>
          {NAV_ICONS.mais}Mais
        </button>
      </nav>

    </div>
    </AppLock>
  );
}

// ─── SIDE DRAWER NAVIGATION ──────────────────────────────────────────────────
function NavDrawer({ open, onClose, tab, setTab, tabs, household, memberA, memberB, onLogout, me, onTour }) {
  const go = (id) => { setTab(id); onClose(); };
  return (
    <>
      {/* Overlay escuro */}
      <div onClick={onClose} style={{
        position:"fixed", inset:0, background:"rgba(0,0,0,.5)", zIndex:300,
        opacity:open?1:0, pointerEvents:open?"all":"none", transition:"opacity .2s",
      }}/>
      {/* Painel lateral */}
      <div style={{
        position:"fixed", top:0, left:0, bottom:0, width:290,
        background:C.card, zIndex:301,
        transform:open?"translateX(0)":"translateX(-110%)",
        transition:"transform .27s cubic-bezier(.4,0,.2,1)",
        display:"flex", flexDirection:"column",
        boxShadow:"6px 0 30px rgba(0,0,0,.18)",
      }}>
        {/* Cabeçalho do drawer */}
        <div style={{ background:C.header, padding:"20px 18px 16px", color:"#fff" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              {/* Avatar do usuário logado — destaque */}
              <div style={{ width:42, height:42, borderRadius:"50%", background:"rgba(255,255,255,.95)", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:900, fontSize:18, color:C.primary, boxShadow:"0 2px 8px rgba(0,0,0,.18)", border:"2.5px solid rgba(255,255,255,.7)" }}>
                {(memberA?.[0]||"?").toUpperCase()}
              </div>
              {/* Avatar do parceiro — menor */}
              <div style={{ width:30, height:30, borderRadius:"50%", background:"rgba(255,255,255,.25)", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, fontSize:13, color:"#fff", border:"2px solid rgba(255,255,255,.4)" }}>
                {(memberB?.[0]||"?").toUpperCase()}
              </div>
            </div>
            <button onClick={onClose} style={{ background:"rgba(255,255,255,.15)", border:"none", borderRadius:8, width:44, height:44, color:"#fff", cursor:"pointer", fontSize:18, fontFamily:"inherit" }}>✕</button>
          </div>
          <div style={{ fontWeight:900, fontSize:17 }}>{household?.name || "Finanças da Casa"}</div>
          <div style={{ fontSize:12, opacity:.75, marginTop:2 }}>
            <span style={{ fontWeight:700 }}>{memberA}</span>
            <span style={{ opacity:.6 }}> & {memberB}</span>
          </div>
        </div>

        {/* Itens de navegação */}
        <div style={{ flex:1, overflowY:"auto", padding:"8px 0" }}>
          {tabs.map(t=>(
            <button key={t.id} onClick={()=>go(t.id)} style={{
              display:"flex", alignItems:"center", gap:14,
              width:"100%", padding:"15px 18px",
              border:"none", borderLeft:tab===t.id?`4px solid ${C.primary}`:"4px solid transparent",
              background:tab===t.id?C.pLight:"transparent",
              color:tab===t.id?C.primary:C.text,
              fontSize:16, fontWeight:tab===t.id?800:500,
              cursor:"pointer", fontFamily:"inherit", textAlign:"left",
              WebkitTapHighlightColor:"transparent",
            }}>
              <span style={{ width:24, height:24, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>

        {/* Botões inferiores */}
        <div style={{ padding:"16px 18px", borderTop:`1px solid ${C.border}`, paddingBottom:"calc(16px + env(safe-area-inset-bottom))", display:"flex", flexDirection:"column", gap:10 }}>
          <button onClick={onTour} style={{
            width:"100%", padding:"11px 0", background:C.pLight, color:C.primary,
            border:`1.5px solid ${C.primary}`, borderRadius:12, fontWeight:700, fontSize:14,
            cursor:"pointer", fontFamily:"inherit", display:"flex", alignItems:"center", justifyContent:"center", gap:7,
          }}>🎓 Ver Tutorial</button>
          <button onClick={onLogout} style={{
            width:"100%", padding:"13px 0", background:C.dLight, color:C.danger,
            border:"none", borderRadius:12, fontWeight:700, fontSize:15,
            cursor:"pointer", fontFamily:"inherit",
          }}>Sair da conta</button>
        </div>
      </div>
    </>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function DashTab({ memberA, memberB, salA, salB, fixA, fixB, varA, varB, cardA, cardB, totA, totB, pctA, pctB, ticket, catData, active, goals, mExp, mTxs, setTab, mode, billPay, month, year, income, exps, txs, mb, monthBreakdown, hide, toggleHide }) {
  const totalIncome  = salA + salB;
  // houseTotal centralizado: usa totA+totB do estado compartilhado
  // que já inclui fixas + variáveis + cartões + parcelas (mInst)
  // Ticket é separado pois "não conta no saldo" (benefício alimentação)
  const houseTotal   = totA + totB;
  const saldo        = totalIncome - houseTotal;
  const isJoint      = mode === "joint";

  // ── Fluxo dos últimos 6 meses ──────────────────────────────────────────────
  const flowData = [];
  for (let i = 5; i >= 0; i--) {
    let m = month - i, y = year;
    while (m < 0) { m += 12; y--; }
    const rec = (income?.data || [])
      .filter(s => s.month === m && s.year === y && s.status === "received")
      .reduce((s, r) => s + Number(r.received_amount || 0), 0);
    const desp = monthBreakdown(m, y).total;
    flowData.push({
      name: MONTHS_FULL[m].slice(0, 3),
      Receita: Math.round(rec),
      Despesas: Math.round(desp),
      saldo: Math.round(rec - desp),
    });
  }
  const hasFlowData = flowData.some(d => d.Receita > 0 || d.Despesas > 0);

  // Contas vencendo em até 2 dias
  const today     = new Date();
  const dayNow    = today.getDate();
  const pendingBills = (billPay?.forPeriod(month, year) || [])
    .filter(b => b.status === "pending" && b.due_day && b.amount > 0);
  // Mesma regra da aba Contas a Pagar: vencida = dia de vencimento já passou
  const overdueBills = pendingBills.filter(b => b.due_day < dayNow);
  const urgentBills  = pendingBills.filter(b => b.due_day >= dayNow && b.due_day <= dayNow + 2);

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:18 }}>
      {(!salA && !salB) && (
        <div style={{ background:C.wSoft, border:`1.5px solid ${C.wBorder}`, borderRadius:12, padding:"12px 16px", color:C.wText, fontSize:13, fontWeight:500 }}>
          Registre a renda deste mês na aba <strong>Renda</strong> para ver os indicadores completos.
        </div>
      )}

      {/* Alertas de vencimento: vencidas primeiro (vermelho), depois próximos 2 dias (âmbar) */}
      {(overdueBills.length > 0 || urgentBills.length > 0) && (
        <div onClick={()=>setTab("contas")} style={{ display:"flex", flexDirection:"column", gap:10, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}>
          {[
            { list:overdueBills, title:"Contas vencidas",           totalLabel:"Total vencido", bg:C.dSoft, bd:C.dBorder, tx:C.dText },
            { list:urgentBills,  title:"Vence nos próximos 2 dias", totalLabel:"Total a vencer", bg:C.wSoft, bd:C.wBorder, tx:C.wText },
          ].filter(g => g.list.length > 0).map(g => (
            <div key={g.title} style={{ background:g.bg, border:`1.5px solid ${g.bd}`, borderRadius:14, padding:"12px 16px" }}>
              <div style={{ fontWeight:800, fontSize:13, color:g.tx, marginBottom:8 }}>{g.title}</div>
              {g.list.slice(0,3).map((b,i)=>(
                <div key={i} style={{ display:"flex", justifyContent:"space-between", fontSize:13, color:g.tx, padding:"3px 0" }}>
                  <span>{b.name}</span><span style={{ fontWeight:700 }}>{fmt(b.amount)}</span>
                </div>
              ))}
              {g.list.length > 3 && <div style={{ fontSize:12, color:g.tx, marginTop:4 }}>+{g.list.length-3} mais · Ver todas →</div>}
              <div style={{ marginTop:8, paddingTop:8, borderTop:`1px solid ${g.bd}`, display:"flex", justifyContent:"space-between" }}>
                <span style={{ fontSize:12, color:g.tx, fontWeight:700 }}>{g.totalLabel}</span>
                <span style={{ fontSize:14, fontWeight:900, color:g.tx }}>{fmt(g.list.reduce((t,b)=>t+Number(b.amount||0),0))}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Card de saldo em destaque */}
      <div style={{ background:`linear-gradient(135deg, ${C.hero1}, ${C.hero2})`, borderRadius:22, padding:"20px 20px 16px", color:"#fff", boxShadow:"0 10px 30px rgba(79,70,229,.22)", border:"1px solid rgba(255,255,255,.12)" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:10 }}>
          <div style={{ fontSize:12, fontWeight:700, opacity:.8, letterSpacing:".06em", textTransform:"uppercase" }}>Saldo de {MONTHS_FULL[month]} {year}</div>
          <button onClick={toggleHide} aria-label={hide?"Mostrar valores":"Ocultar valores"} style={{ background:"rgba(255,255,255,.16)", border:"none", borderRadius:12, width:44, height:44, color:"#fff", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {hide
                ? <><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></>
                : <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>}
            </svg>
          </button>
        </div>
        <div onClick={()=>setTab("metas")} style={{ fontSize:36, fontWeight:800, letterSpacing:"-.02em", margin:"4px 0 8px", cursor:"pointer" }}>{fmt(saldo)}</div>
        <span style={{ display:"inline-block", fontSize:12, fontWeight:700, padding:"4px 10px", borderRadius:999, background:saldo>=0?"rgba(52,211,153,.24)":"rgba(248,113,113,.30)" }}>{saldo>=0?"Livre para poupança":"Gastos acima da renda"}</span>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginTop:16 }}>
          <div onClick={()=>setTab("renda")} style={{ background:"rgba(255,255,255,.12)", borderRadius:14, padding:"10px 12px", cursor:"pointer" }}>
            <div style={{ fontSize:12, fontWeight:700, opacity:.75, textTransform:"uppercase", letterSpacing:".05em" }}>Renda</div>
            <div style={{ fontSize:17, fontWeight:800, marginTop:2 }}>{fmt(totalIncome)}</div>
          </div>
          <div onClick={()=>setTab("contas")} style={{ background:"rgba(255,255,255,.12)", borderRadius:14, padding:"10px 12px", cursor:"pointer" }}>
            <div style={{ fontSize:12, fontWeight:700, opacity:.75, textTransform:"uppercase", letterSpacing:".05em" }}>Gastos</div>
            <div style={{ fontSize:17, fontWeight:800, marginTop:2 }}>{fmt(houseTotal)}</div>
          </div>
        </div>
        <div style={{ fontSize:12, opacity:.7, marginTop:10 }}>Contas {fmt(mb.fixed+mb.cardD+mb.debts)} + variáveis {fmt(mb.varD)}</div>
      </div>

      {/* Cards de resumo — clicáveis */}
      <div style={{ display:ticket>0?"grid":"none", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:12 }}>
        {[
          ...(ticket>0?[{ icon:UI.ticket, title:"Via Ticket", value:fmt(ticket), sub:"Não conta no saldo", c:C.muted, toTab:null }]:[]),
        ].map(({icon,title,value,sub,c,toTab})=>(
          <div key={title} onClick={toTab?()=>setTab(toTab):undefined}
            style={{ background:C.card, borderRadius:18, padding:"16px 18px", boxShadow:"0 2px 10px rgba(79,70,229,.07)", border:`1px solid ${C.border}`, borderTop:`4px solid ${c}`, cursor:toTab?"pointer":"default", position:"relative", transition:"transform .12s", WebkitTapHighlightColor:"transparent" }}
            onPointerDown={e=>{ if(toTab) e.currentTarget.style.transform="scale(.97)"; }}
            onPointerUp={e=>{ e.currentTarget.style.transform=""; }}
            onPointerLeave={e=>{ e.currentTarget.style.transform=""; }}
          >
            <div style={{ marginBottom:8, display:"flex", alignItems:"center", opacity:.85 }}>{icon}</div>
            <div style={{ fontSize:12, color:C.sub, fontWeight:700, textTransform:"uppercase", marginBottom:4 }}>{title}</div>
            <div style={{ fontSize:21, fontWeight:900, color:c, marginBottom:2 }}>{value}</div>
            <div style={{ fontSize:12, color:C.muted }}>{sub}</div>
            {toTab && <div style={{ position:"absolute", top:12, right:14, color:C.muted, fontSize:16, opacity:.4 }}>›</div>}
          </div>
        ))}
      </div>

      {/* Cards individuais (split) ou card conjunto (joint) */}
      {isJoint ? (
        // Modo Conjunto — um card único da casa
        <div onClick={()=>setTab("renda")} style={{ background:C.card, borderRadius:18, padding:"16px 18px", boxShadow:"0 2px 10px rgba(79,70,229,.07)", border:`1px solid ${C.border}`, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}
          onPointerDown={e=>e.currentTarget.style.transform="scale(.98)"}
          onPointerUp={e=>e.currentTarget.style.transform=""}
          onPointerLeave={e=>e.currentTarget.style.transform=""}>
          <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:14 }}>
            <div style={{ width:44, height:44, borderRadius:"50%", background:C.pLight, display:"flex", alignItems:"center", justifyContent:"center", color:C.primary }}>{UI.home}</div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:900, fontSize:16, color:C.text }}>A Casa — Modo Conjunto</div>
              <div style={{ fontSize:12, color:C.muted }}>{totalIncome > 0 ? `Renda total: ${fmt(totalIncome)}` : "Sem renda registrada"}</div>
            </div>
            <Badge color={healthColor((totA+totB)/(totalIncome||1))}>{healthLabel((totA+totB)/(totalIncome||1))}</Badge>
          </div>
          <div style={{ marginBottom:12 }}>
            <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:C.sub, marginBottom:5 }}>
              <span>Comprometimento</span>
              <span style={{ fontWeight:800, color:healthColor((totA+totB)/(totalIncome||1)) }}>{totalIncome>0?`${(((totA+totB)/totalIncome)*100).toFixed(1)}%`:"—"}</span>
            </div>
            <ProgressBar value={totA+totB} max={totalIncome||1} color={healthColor((totA+totB)/(totalIncome||1))} height={10}/>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8 }}>
            {[["Fixas",fmt(fixA+fixB),C.text],["Variáveis",fmt(varA+varB+cardA+cardB),C.text],["Disponível",fmt(totalIncome-(totA+totB)),(totalIncome-(totA+totB))>=0?C.success:C.danger]].map(([l,v,c])=>(
              <div key={l} style={{ background:C.soft, borderRadius:10, padding:"8px 10px" }}>
                <div style={{ fontSize:12, color:C.muted, fontWeight:700, textTransform:"uppercase", marginBottom:2 }}>{l}</div>
                <div style={{ fontSize:13, fontWeight:800, color:c }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
        {[
          { name:memberA, sal:salA, tot:totA, fix:fixA, vari:varA+cardA, pct:pctA, color:C.primary, bg:C.pLight },
          { name:memberB, sal:salB, tot:totB, fix:fixB, vari:varB+cardB, pct:pctB, color:C.success, bg:C.sSoft },
        ].map(p=>{
          const avail = (p.sal||0) - p.tot;
          const col   = healthColor(p.pct);
          return (
            <div key={p.name}
              onClick={()=>setTab("renda")}
              style={{ background:C.card, borderRadius:18, padding:"16px 18px", boxShadow:"0 2px 10px rgba(79,70,229,.07)", border:`1px solid ${C.border}`, cursor:"pointer", position:"relative", transition:"transform .12s", WebkitTapHighlightColor:"transparent" }}
              onPointerDown={e=>{ e.currentTarget.style.transform="scale(.98)"; }}
              onPointerUp={e=>{ e.currentTarget.style.transform=""; }}
              onPointerLeave={e=>{ e.currentTarget.style.transform=""; }}
            >
              <div style={{ position:"absolute", top:14, right:14, color:C.muted, fontSize:16, opacity:.4 }}>›</div>
              <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:14 }}>
                <div style={{ width:44, height:44, borderRadius:"50%", background:p.bg, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:900, fontSize:18, color:p.color, flexShrink:0 }}>
                  {p.name[0].toUpperCase()}
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:900, fontSize:16, color:C.text }}>{p.name}</div>
                  <div style={{ fontSize:12, color:C.muted, marginTop:1 }}>
                    {p.sal > 0 ? `Recebido: ${fmt(p.sal)}` : "Sem renda registrada"}
                  </div>
                </div>
                <Badge color={col}>{healthLabel(p.pct)}</Badge>
              </div>
              <div style={{ marginBottom:12 }}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:C.sub, marginBottom:5 }}>
                  <span>Comprometimento</span>
                  <span style={{ color:col, fontWeight:800 }}>{p.sal>0?`${(p.pct*100).toFixed(1)}%`:"—"}</span>
                </div>
                <ProgressBar value={p.tot} max={p.sal||1} color={col} height={10}/>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8 }}>
                {[["Fixas",fmt(p.fix),C.text],["Variáveis",fmt(p.vari),C.text],["Disponível",fmt(avail),avail>=0?C.success:C.danger]].map(([l,v,c])=>(
                  <div key={l} style={{ background:C.soft, borderRadius:10, padding:"8px 10px" }}>
                    <div style={{ fontSize:12, color:C.muted, fontWeight:700, textTransform:"uppercase", marginBottom:2 }}>{l}</div>
                    <div style={{ fontSize:13, fontWeight:800, color:c }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      )} {/* end split/joint conditional */}

      {/* Gráficos — empilhados (melhor no mobile) */}
      {catData.length>0 && (
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          <Card>
            <STitle>Gastos por Categoria</STitle>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={catData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85}
                  label={({percent})=>`${(percent*100).toFixed(0)}%`} labelLine={false} fontSize={12}>
                  {catData.map((e,i)=><Cell key={i} fill={e.color}/>)}
                </Pie>
                <Tooltip formatter={v=>fmt(v)} allowEscapeViewBox={{ x:false, y:true }}/>
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display:"flex", flexWrap:"wrap", gap:"6px 14px", marginTop:8 }}>
              {catData.map((c,i)=>(
                <span key={i} style={{ fontSize:12, color:C.sub, display:"flex", alignItems:"center", gap:5 }}>
                  <span style={{ width:9,height:9,borderRadius:"50%",background:c.color,display:"inline-block",flexShrink:0 }}/>
                  {c.name}
                </span>
              ))}
            </div>
          </Card>

          <Card>
            <STitle>Comprometimento</STitle>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart
                data={[
                  {name:memberA, Comprometido:totA, Disponível:Math.max(0,salA-totA)},
                  {name:memberB, Comprometido:totB, Disponível:Math.max(0,salB-totB)},
                ]}
                margin={{ top:5, right:10, left:0, bottom:5 }}
              >
                <XAxis dataKey="name" tick={{fontSize:13, fill:C.sub}}/>
                <YAxis tickFormatter={v=>HIDE_VALUES?"":(v>=1000?`${(v/1000).toFixed(0)}k`:v)} tick={{fontSize:12, fill:C.sub}} width={36}/>
                <Tooltip
                  formatter={v=>fmt(v)}
                  allowEscapeViewBox={{ x:false, y:true }}
                  wrapperStyle={{ zIndex:10 }}
                />
                <Legend wrapperStyle={{fontSize:12}}/>
                <Bar dataKey="Comprometido" fill="#ef4444" radius={[5,5,0,0]}/>
                <Bar dataKey="Disponível"   fill="#10b981" radius={[5,5,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      )}

      {/* Fluxo Mensal */}
      {hasFlowData && (
        <Card>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
            <STitle style={{ margin:0 }}>Fluxo Mensal</STitle>
            <span style={{ fontSize:12, color:C.muted }}>últimos 6 meses</span>
          </div>
          {/* Saldo líquido do mês atual destacado */}
          {(() => {
            const cur = flowData[flowData.length - 1];
            const ok  = cur.saldo >= 0;
            return (
              <div style={{ display:"flex", gap:8, marginBottom:12 }}>
                {[
                  { label:"Receita", val:cur.Receita, c:C.success },
                  { label:"Despesas", val:cur.Despesas, c:C.danger },
                  { label:"Saldo", val:cur.saldo, c:ok?C.success:C.danger },
                ].map(({ label, val, c }) => (
                  <div key={label} style={{ flex:1, background:C.soft, borderRadius:10, padding:"8px 10px" }}>
                    <div style={{ fontSize:12, color:C.muted, fontWeight:700, textTransform:"uppercase", marginBottom:2 }}>{label}</div>
                    <div style={{ fontSize:13, fontWeight:800, color:c }}>{fmt(val)}</div>
                  </div>
                ))}
              </div>
            );
          })()}
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={flowData} margin={{ top:4, right:4, left:0, bottom:4 }} barCategoryGap="28%">
              <XAxis dataKey="name" tick={{ fontSize:12, fill:C.sub }} />
              <YAxis tickFormatter={v => HIDE_VALUES ? "" : (v >= 1000 ? `${(v/1000).toFixed(0)}k` : v)} tick={{ fontSize:12, fill:C.sub }} width={32} />
              <Tooltip
                formatter={(v, name) => [fmt(v), name]}
                allowEscapeViewBox={{ x:false, y:true }}
                wrapperStyle={{ zIndex:10 }}
              />
              <Legend wrapperStyle={{ fontSize:12 }} />
              <Bar dataKey="Receita"  fill="#10b981" radius={[5,5,0,0]} />
              <Bar dataKey="Despesas" fill="#ef4444" radius={[5,5,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Metas — clicável */}
      {goals.data.length>0 && (
        <div
          onClick={()=>setTab("metas")}
          style={{ background:C.card, borderRadius:18, padding:"20px 22px", boxShadow:"0 2px 10px rgba(79,70,229,.07)", border:`1px solid ${C.border}`, cursor:"pointer", position:"relative", WebkitTapHighlightColor:"transparent" }}
          onPointerDown={e=>{ e.currentTarget.style.transform="scale(.98)"; }}
          onPointerUp={e=>{ e.currentTarget.style.transform=""; }}
          onPointerLeave={e=>{ e.currentTarget.style.transform=""; }}
        >
          <div style={{ position:"absolute", top:14, right:16, color:C.muted, fontSize:16, opacity:.4 }}>›</div>
          <STitle>Metas de Poupança</STitle>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            {goals.data.map(g=>{
              const p=Math.min((Number(g.current_amount)||0)/(Number(g.target_amount)||1),1);
              return <div key={g.id}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5, fontSize:13 }}>
                  <span style={{ fontWeight:700 }}>{g.name}</span>
                  <span style={{ color:C.sub }}>{fmt(g.current_amount)} / {fmt(g.target_amount)}</span>
                </div>
                <ProgressBar value={g.current_amount} max={g.target_amount} color={p>=1?C.success:C.primary} height={9}/>
              </div>;
            })}
          </div>
        </div>
      )}
    </div>
  );
}


// ─── RENDA ────────────────────────────────────────────────────────────────────
// Seção de renda individual — genérica para qualquer membro
function MemberIncomeSection({ member, income, month, year }) {
  const TYPE_OPTS = [
    { id:"clt",       label:"CLT"       },
    { id:"freelance", label:"Freelance"  },
    { id:"other",     label:"Outro"      },
  ];
  const [type,     setType]    = useState("freelance");
  const [fName,    setFName]   = useState("");
  const [fAmt,     setFAmt]    = useState("");
  const [fDate,    setFDate]   = useState(today());
  const [marking,  setMarking] = useState(null);
  const [markAmt,  setMarkAmt] = useState("");
  const [markDate, setMarkDate]= useState(today());
  const [confirmEl, askConfirm] = useConfirm();

  const mInc    = income.data.filter(s=>s.member_name===member&&s.month===month&&s.year===year);
  const cltList = mInc.filter(s=>s.source_type==="clt");
  const received= mInc.filter(s=>s.status==="received").reduce((a,s)=>a+Number(s.received_amount||0),0);
  const pending = mInc.filter(s=>s.status==="pending" ).reduce((a,s)=>a+Number(s.expected_amount||0),0);

  const hasPrevCLT = () => {
    const pm=month===0?11:month-1, py=month===0?year-1:year;
    return income.data.some(s=>s.member_name===member&&s.month===pm&&s.year===py&&s.source_type==="clt");
  };

  const add = async () => {
    if (!fName||!fAmt) return;
    if (type==="clt") {
      await income.insert({ member_name:member, source_name:fName, source_type:"clt",
        expected_amount:Number(fAmt), status:"pending", month, year });
    } else {
      await income.insert({ member_name:member, source_name:fName, source_type:type,
        received_amount:Number(fAmt), received_date:fDate, status:"received", month, year });
    }
    setFName(""); setFAmt("");
  };

  const copyPrev = async () => {
    const pm=month===0?11:month-1, py=month===0?year-1:year;
    const prev=income.data.filter(s=>s.member_name===member&&s.month===pm&&s.year===py&&s.source_type==="clt");
    for (const s of prev) await income.insert({ member_name:member, source_name:s.source_name,
      source_type:"clt", expected_amount:s.expected_amount, status:"pending", month, year });
  };

  const markReceived = async (id) => {
    if (!markAmt) return;
    await income.update(id, { status:"received", received_amount:Number(markAmt), received_date:markDate });
    setMarking(null); setMarkAmt(""); setMarkDate(today());
  };

  const SRC_ICON = { clt:"CLT", freelance:"Free", other:"Outro" };

  return (
    <Card style={{ borderLeft:`5px solid ${C.primary}` }}>
      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <div>
          <h2 style={{ margin:0, fontSize:16, fontWeight:800, color:C.text }}>{member}</h2>
        </div>
        <div style={{ textAlign:"right" }}>
          <div style={{ fontSize:12, color:C.sub, fontWeight:700, textTransform:"uppercase" }}>Recebido</div>
          <div style={{ fontSize:20, fontWeight:900, color:C.primary }}>{fmt(received)}</div>
          {pending>0&&<div style={{ fontSize:12, color:C.warn, marginTop:2 }}>{fmt(pending)} pendente</div>}
        </div>
      </div>

      {/* Seletor de tipo */}
      <div style={{ display:"flex", background:C.soft, borderRadius:12, padding:4, marginBottom:14 }}>
        {TYPE_OPTS.map(t=>(
          <button key={t.id} onClick={()=>setType(t.id)} style={{
            flex:1, padding:"8px 4px", border:"none", borderRadius:9, fontSize:12,
            fontWeight:type===t.id?800:500, cursor:"pointer", fontFamily:"inherit",
            background:type===t.id?C.card:"transparent",
            color:type===t.id?C.primary:C.muted,
            boxShadow:type===t.id?"0 1px 4px rgba(0,0,0,.08)":"none",
            transition:"all .15s",
          }}>{t.label}</button>
        ))}
      </div>

      {/* Formulário */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
        <Field label={type==="clt"?"Nome do empregador":"Descrição"} span={2}>
          <Input placeholder={type==="clt"?"Ex: Empresa ABC…":"Ex: Projeto X, Consultoria…"} value={fName} onChange={e=>setFName(e.target.value)}/>
        </Field>
        <Field label={type==="clt"?"Salário esperado (R$)":"Valor recebido (R$)"}>
          <CurrencyInput value={fAmt} onChange={setFAmt}/>
        </Field>
        {type!=="clt"&&(
          <Field label="Data de recebimento">
            <Input type="date" value={fDate} onChange={e=>setFDate(e.target.value)}/>
          </Field>
        )}
      </div>

      <div style={{ display:"flex", gap:8, marginBottom:16 }}>
        <Btn onClick={add} style={{ flex:1 }}>
          {type==="clt"?"+ Adicionar Empregador":"+ Registrar Recebimento"}
        </Btn>
        {type==="clt"&&hasPrevCLT()&&cltList.length===0&&(
          <Btn variant="ghost" onClick={copyPrev} style={{ fontSize:12, padding:"9px 12px" }}>Copiar mês anterior</Btn>
        )}
      </div>

      {/* Lista de entradas */}
      {mInc.length>0&&(
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {[...mInc].sort((a,b)=>(b.received_date||"").localeCompare(a.received_date||"")).map(s=>{
            const isCLT = s.source_type==="clt";
            const recv  = s.status==="received";
            const isM   = marking===s.id;
            return (
              <div key={s.id} style={{
                border:`1.5px solid ${recv&&isCLT?C.sBorder:C.border}`,
                background:recv&&isCLT?C.sSoft:C.card,
                borderRadius:13, padding:"11px 13px"
              }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <span style={{ fontSize:12, fontWeight:700, color:C.sub, background:C.pLight, borderRadius:6, padding:"2px 5px" }}>{SRC_ICON[s.source_type]||"···"}</span>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:700, fontSize:13 }}>{s.source_name}</div>
                    <div style={{ fontSize:12, color:C.muted }}>
                      {isCLT
                        ? recv ? `Recebido em ${s.received_date} · ${fmt(s.received_amount)}` : `Esperado: ${fmt(s.expected_amount)}`
                        : `${s.received_date} · ${fmt(s.received_amount)}`
                      }
                    </div>
                  </div>
                  <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                    {isCLT&&(recv
                      ? <Badge color={C.success}>Recebido</Badge>
                      : <Badge color={C.warn}>Pendente</Badge>
                    )}
                    {isCLT&&!recv&&(
                      <Btn onClick={()=>{ setMarking(s.id); setMarkAmt(String(s.expected_amount||"")); }} style={{ fontSize:12, padding:"5px 10px" }}>✓ Confirmar</Btn>
                    )}
                    <button onClick={()=>askConfirm(`Excluir receita "${s.source_name||SRC_ICON[s.source_type]||"sem nome"}"?`, ()=>income.remove(s.id))} style={{ background:"none", border:`1.5px solid ${C.dLight}`, borderRadius:8, width:44, height:44, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>{UI.trash}</button>
                  </div>
                </div>
                {isM&&(
                  <div style={{ marginTop:10, padding:"10px 12px", background:C.wSoft, borderRadius:10, display:"grid", gridTemplateColumns:"1fr 1fr auto auto", gap:10, alignItems:"end" }}>
                    <Field label="Valor recebido (R$)"><CurrencyInput value={markAmt} onChange={setMarkAmt}/></Field>
                    <Field label="Data"><Input type="date" value={markDate} onChange={e=>setMarkDate(e.target.value)}/></Field>
                    <Btn onClick={()=>markReceived(s.id)}>Salvar</Btn>
                    <Btn variant="ghost" onClick={()=>setMarking(null)}>✕</Btn>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {mInc.length===0&&<Empty msg={`Nenhuma entrada de renda para ${member} neste mês.`}/>}
      {confirmEl}
    </Card>
  );
}

function RendaTab({ memberA, memberB, income, month, year }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:18 }}>
      <MemberIncomeSection member={memberA} income={income} month={month} year={year}/>
      <MemberIncomeSection member={memberB} income={income} month={month} year={year}/>
    </div>
  );
}

// ─── CONTAS FIXAS ─────────────────────────────────────────────────────────────
function FixasTab({ bills, billPay, memberA, memberB, sh }) {
  const blank = { name:"", category:"moradia", amount:"", is_variable:false, split_type:"half", split_member:"", split_pct:"", due_day:"" };
  const [form, setForm] = useState(blank);
  const [editing, setEd] = useState(null);
  const [saveErr, setSaveErr] = useState("");
  const [confirmEl, askConfirm] = useConfirm();
  const f = k => v => setForm(p=>({...p,[k]:v}));

  const save = async () => {
    if (!form.name||!form.amount) return;
    setSaveErr("");
    const row = cleanSplit({ ...form, amount:Number(form.amount), due_day:form.due_day?Number(form.due_day):null });
    const wasVariable = editing ? !!bills.data.find(x=>x.id===editing)?.is_variable : false;
    const res = editing ? await bills.update(editing, row) : await bills.insert(row);
    if (res?.error) { setSaveErr("Não foi possível salvar: " + (res.error.message || "erro desconhecido")); return; }
    if (editing) {
      await billPay?.syncPendingBySource(editing, {
        name: row.name, amount: row.amount, due_day: row.due_day,
        ...((row.is_variable || wasVariable) ? { expected_amount: row.is_variable ? row.amount : null } : {}),
      });
      setEd(null);
    }
    setForm(blank);
  };

  const toggle = id => { const b=bills.data.find(x=>x.id===id); bills.update(id,{active:!b.active}); };
  const del    = (id, name) => askConfirm(
    `Excluir "${name}"?`,
    async () => {
      const { error } = await bills.remove(id);
      if (!error) await billPay?.removePendingBySource(id);
    },
    "Esta conta fixa será removida permanentemente. As contas pendentes dela saem de Contas a Pagar; meses já pagos continuam no histórico."
  );
  const edit   = b => { setForm({name:b.name,category:b.category,amount:String(b.amount),is_variable:!!b.is_variable,split_type:b.split_type,split_member:b.split_member||"",split_pct:b.split_pct==null?"":String(b.split_pct),due_day:String(b.due_day||"")}); setEd(b.id); setTimeout(()=>document.getElementById("form-conta-fixa")?.scrollIntoView({behavior:"smooth",block:"start"}),50); };

  let tCasa=0, tA=0, tB=0;
  bills.data.filter(b=>b.active!==false).forEach(b=>{ const s=sh(b); tA+=s[memberA]||0; tB+=s[memberB]||0; tCasa+=Number(b.amount); });

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:18 }}>
      <div id="form-conta-fixa" style={{ scrollMarginTop:80 }}>
      <Card>
        <STitle>{editing?"Editar Conta Fixa":"Nova Conta Fixa"}</STitle>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14 }}>
          <Field label="Nome" span={2}><Input placeholder="Ex: Aluguel, Netflix…" value={form.name} onChange={e=>f("name")(e.target.value)}/></Field>
          <Field label="Categoria"><Select value={form.category} onChange={e=>f("category")(e.target.value)}>{Object.entries(CATS).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</Select></Field>
          <Field label={form.is_variable?"Valor estimado (R$)":"Valor (R$)"}><CurrencyInput value={form.amount} onChange={v=>f("amount")(v)}/></Field>
          <Field label="Tipo de valor">
            <Select value={form.is_variable?"var":"fix"} onChange={e=>f("is_variable")(e.target.value==="var")}>
              <option value="fix">Fixo (sempre igual)</option>
              <option value="var">Varia todo mês</option>
            </Select>
          </Field>
          <SplitPicker form={form} set={pp=>setForm(x=>({...x,...pp}))} memberA={memberA} memberB={memberB} amount={form.amount}/>
          <Field label="Vence dia"><Input type="number" placeholder="Ex: 10" min={1} max={31} value={form.due_day} onChange={e=>f("due_day")(e.target.value)}/></Field>
        </div>
        {form.amount&&(
          <div style={{ background:C.pLight, borderRadius:10, padding:"8px 14px", marginBottom:12, fontSize:13, color:C.primary }}>
            {form.split_type==="half"&&`${memberA}: ${fmt(Number(form.amount)/2)} · ${memberB}: ${fmt(Number(form.amount)/2)}`}
            {form.split_type==="specific"&&form.split_member&&`${form.split_member} paga: ${fmt(Number(form.amount))}`}
          </div>
        )}
        {saveErr && <div style={{ color:C.dText, background:C.dSoft, border:`1.5px solid ${C.dBorder}`, borderRadius:8, padding:"8px 10px", fontSize:12, fontWeight:600, marginBottom:10 }}>{saveErr}</div>}
        <div style={{ display:"flex", gap:10 }}>
          <Btn onClick={save} style={{ flex:1 }}>{editing?"Salvar Edição":"Adicionar Conta Fixa"}</Btn>
          {editing&&<Btn variant="ghost" onClick={()=>{setEd(null);setForm(blank);}}>Cancelar</Btn>}
        </div>
      </Card>
      </div>

      {bills.data.length>0&&(
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12 }}>
          {[["Casa",fmt(tCasa),C.text],[`${memberA}`,fmt(tA),C.primary],[`${memberB}`,fmt(tB),C.success]].map(([l,v,c])=>(
            <Card key={l} style={{ textAlign:"center", padding:"14px 16px" }}>
              <div style={{ fontSize:12, color:C.sub, fontWeight:700, textTransform:"uppercase", marginBottom:4 }}>{l}</div>
              <div style={{ fontSize:20, fontWeight:900, color:c }}>{v}</div>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <STitle>Contas Fixas ({bills.data.filter(b=>b.active!==false).length} ativas)</STitle>
        {bills.data.length===0?<Empty msg="Nenhuma conta fixa cadastrada."/>:(
          <div style={{ display:"flex", flexDirection:"column", gap:9 }}>
            {bills.data.map(b=>{
              const cat=CATS[b.category]||{}; const s=sh(b); const off=b.active===false;
              return <div key={b.id} style={{ padding:"12px 14px", border:`1.5px solid ${C.border}`, borderRadius:13, opacity:off?.45:1, background:off?C.soft:C.card }}>
                {/* Linha 1: ícone + nome + valor */}
                <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:8 }}>
                  <span style={{ flexShrink:0 }}><CatDot color={cat.color} size={18}/></span>
                  <div style={{ flex:1, fontWeight:700, fontSize:14, lineHeight:1.3 }}>
                    {b.name} {off&&<Badge color={C.muted}>pausada</Badge>}
                  </div>
                  <div style={{ flexShrink:0, textAlign:"right" }}><div style={{ fontWeight:900, fontSize:15, color:C.text }}>{fmt(b.amount)}</div>{b.is_variable&&<div style={{ fontSize:12, fontWeight:700, color:C.warn }}>estimado</div>}</div>
                </div>
                {/* Linha 2: detalhes + botões */}
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", paddingLeft:30 }}>
                  <div style={{ fontSize:12, color:C.muted, flex:1, paddingRight:8 }}>
                    {b.split_type==="half"
                      ? `V: ${fmt(s[memberA])} · H: ${fmt(s[memberB])}`
                      : b.split_type==="percent"
                        ? `${memberA}: ${fmt(s[memberA])} · ${memberB}: ${fmt(s[memberB])}`
                        : `${b.split_member} paga tudo`}
                    {b.due_day&&` · dia ${b.due_day}`}
                  </div>
                  <div style={{ display:"flex", gap:6, flexShrink:0 }}>
                    <button onClick={()=>toggle(b.id)} title={off?"Ativar":"Pausar"} style={{ background:"none", border:`1.5px solid ${C.border}`, borderRadius:8, width:44, height:44, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>{off?UI.play:UI.pause}</button>
                    <button onClick={()=>edit(b)} style={{ background:"none", border:`1.5px solid ${C.border}`, borderRadius:8, width:44, height:44, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>{UI.edit}</button>
                    <button onClick={()=>del(b.id, b.name)} style={{ background:"none", border:`1.5px solid ${C.dLight}`, borderRadius:8, width:44, height:44, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>{UI.trash}</button>
                  </div>
                </div>
              </div>;
            })}
          </div>
        )}
      </Card>
      {confirmEl}
    </div>
  );
}

// ─── LANÇAMENTOS ──────────────────────────────────────────────────────────────
function LancTab({ exps, memberA, memberB, month, year, mExp }) {
  const blank = { description:"", category:"mercado", amount:"", pay_method:"debit", split_type:"half", split_member:"", split_pct:"", expense_date:today() };
  const [form, setForm] = useState(blank);
  const [confirmEl, askConfirm] = useConfirm();
  const f = k => v => setForm(p=>({...p,[k]:v}));

  const add = async () => {
    if (!form.description||!form.amount) return;
    await exps.insert(cleanSplit({ ...form, amount:Number(form.amount), month, year }));
    setForm(p=>({...p,description:"",amount:""}));
  };

  const sorted = [...mExp].sort((a,b)=>b.expense_date.localeCompare(a.expense_date));
  const sumCash   = mExp.filter(e=>e.pay_method!=="ticket").reduce((a,e)=>a+Number(e.amount),0);
  const sumTicket = mExp.filter(e=>e.pay_method==="ticket").reduce((a,e)=>a+Number(e.amount),0);

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:18 }}>
      <Card>
        <STitle>Novo Lançamento</STitle>
        <div style={{ background:C.pLight, border:`1.5px solid ${C.pBorder}`, borderRadius:10, padding:"10px 14px", marginBottom:14, fontSize:13, color:C.pText }}>
          Gastos no cartão de crédito? Use a aba <strong>Cartões</strong>.
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14 }}>
          <Field label="Descrição" span={2}><Input placeholder="Ex: Farmácia, Combustível…" value={form.description} onChange={e=>f("description")(e.target.value)}/></Field>
          <Field label="Categoria"><Select value={form.category} onChange={e=>f("category")(e.target.value)}>{Object.entries(CATS).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</Select></Field>
          <Field label="Valor (R$)"><CurrencyInput value={form.amount} onChange={v=>f("amount")(v)}/></Field>
          <Field label="Forma de pagamento"><Select value={form.pay_method} onChange={e=>f("pay_method")(e.target.value)}>{PAY_METHODS.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</Select></Field>
          <SplitPicker form={form} set={pp=>setForm(x=>({...x,...pp}))} memberA={memberA} memberB={memberB} amount={form.amount}/>
          <Field label="Data"><Input type="date" value={form.expense_date} onChange={e=>f("expense_date")(e.target.value)}/></Field>
        </div>
        <Btn onClick={add} style={{ width:"100%" }}>Registrar Gasto</Btn>
      </Card>

      {mExp.length>0&&(
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          <Card style={{ textAlign:"center", padding:"14px 16px" }}><div style={{ fontSize:12, color:C.sub, fontWeight:700, textTransform:"uppercase", marginBottom:4 }}>Em Dinheiro/Débito</div><div style={{ fontSize:20, fontWeight:900, color:C.danger }}>{fmt(sumCash)}</div></Card>
          <Card style={{ textAlign:"center", padding:"14px 16px" }}><div style={{ fontSize:12, color:C.sub, fontWeight:700, textTransform:"uppercase", marginBottom:4 }}>Via Ticket</div><div style={{ fontSize:20, fontWeight:900, color:C.muted }}>{fmt(sumTicket)}</div></Card>
        </div>
      )}

      <Card>
        <STitle>{MONTHS_FULL[month]} {year} ({mExp.length})</STitle>
        {sorted.length===0?<Empty msg="Nenhum lançamento neste mês."/>:(
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {sorted.map(e=>{
              const cat=CATS[e.category]||{}; const isT=e.pay_method==="ticket";
              return <div key={e.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 13px", border:`1.5px solid ${C.border}`, borderRadius:12, background:isT?C.soft:C.card }}>
                <span style={{ minWidth:26, display:"flex", alignItems:"center" }}><CatDot color={cat.color} size={16}/></span>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, fontSize:13 }}>{e.description}{isT&&<span style={{ background:C.iLight,color:C.iText,fontSize:12,borderRadius:6,padding:"2px 6px",marginLeft:6 }}>ticket</span>}</div>
                  <div style={{ fontSize:12, color:C.muted, marginTop:1 }}>{e.expense_date} · {splitText(e.split_type,e.split_member,e.split_pct,memberA,memberB)}</div>
                </div>
                <div style={{ fontWeight:800, color:isT?C.muted:C.text, minWidth:85, textAlign:"right" }}>{fmt(e.amount)}</div>
                <button onClick={()=>askConfirm(`Excluir "${e.description}"?`, ()=>exps.remove(e.id))} style={{ background:"none", border:`1.5px solid ${C.dLight}`, borderRadius:8, width:44, height:44, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>{UI.trash}</button>
              </div>;
            })}
          </div>
        )}
      </Card>
      {confirmEl}
    </div>
  );
}

// ─── CARTÕES ──────────────────────────────────────────────────────────────────
function CartoesTab({ cards, txs, memberA, memberB, month, year, mTxs, mInst, instHook, sh }) {
  const blankC = { name:"", bank:"", card_limit:"", closing_day:"", due_day:"", owner:"both" };
  const blankT = { card_id:"", description:"", category:"lazer", amount:"", split_type:"half", split_member:"", split_pct:"", transaction_date:today() };
  const blankP = { card_id:"", description:"", category:"roupas", split_type:"half", split_member:"", split_pct:"", total_installments:"", firstAmount:"", recurAmount:"", first_month:month, first_year:year };
  const [cForm, setCF]          = useState(blankC);
  const [tForm, setTF]          = useState(blankT);
  const [pForm, setPF]          = useState(blankP);
  const [adding,   setAdding]   = useState(null);
  const [expandCard, setExpandCard] = useState({});         // { [cardId]: bool }
  const [expandFatura, setExpandFatura] = useState({});     // { [cardId]: bool }
  const [showInstall, setShowInstall] = useState(false);    // parcelamentos colapsável
  const [confirmEl, askConfirm] = useConfirm();

  const toggleCard   = id => setExpandCard(p=>({...p,[id]:!p[id]}));
  const toggleFatura = id => setExpandFatura(p=>({...p,[id]:!p[id]}));

  const addCard = async () => { if(!cForm.name)return; await cards.insert({...cForm,card_limit:cForm.card_limit?Number(cForm.card_limit):null,closing_day:cForm.closing_day?Number(cForm.closing_day):null,due_day:cForm.due_day?Number(cForm.due_day):null}); setCF(blankC); setAdding(null); };
  const delCard = (id, name) => askConfirm(`Excluir cartão "${name}"?`, async ()=>{ await cards.remove(id); txs.data.filter(t=>t.card_id===id).forEach(t=>txs.remove(t.id)); }, "Todas as transações vinculadas serão removidas.");
  const addTx   = async () => { if(!tForm.card_id||!tForm.description||!tForm.amount)return; await txs.insert(cleanSplit({...tForm,amount:Number(tForm.amount),month,year})); setTF(p=>({...p,description:"",amount:""})); setAdding(null); };
  const addPlan = async () => {
    if (!pForm.card_id||!pForm.description||!pForm.total_installments||!pForm.firstAmount) return;
    const recurAmt = pForm.recurAmount || pForm.firstAmount;
    const { error } = await instHook.createPlan({ ...pForm, total_installments: Number(pForm.total_installments), first_month: Number(pForm.first_month), first_year: Number(pForm.first_year), firstAmount: pForm.firstAmount, recurAmount: recurAmt });
    if (!error) { setPF({...blankP, first_month:month, first_year:year}); setAdding(null); }
  };

  // Card invoice = regular transactions + installments
  const cardTotal = (cardId) => {
    const txTotal   = mTxs.filter(t=>t.card_id===cardId).reduce((a,t)=>a+Number(t.amount),0);
    const instTotal = mInst.filter(i=>i.card_id===cardId).reduce((a,i)=>a+Number(i.amount),0);
    return txTotal + instTotal;
  };

  const activePlans = instHook.activePlans(month, year);

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:18 }}>
      <Card>
        <STitle>Novo Cartão</STitle>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14 }}>
          <Field label="Apelido" span={2}><Input placeholder="Ex: Nubank Vittor" value={cForm.name} onChange={e=>setCF(p=>({...p,name:e.target.value}))}/></Field>
          <Field label="Banco / Bandeira"><Input placeholder="Ex: Nubank Mastercard" value={cForm.bank} onChange={e=>setCF(p=>({...p,bank:e.target.value}))}/></Field>
          <Field label="Dono"><Select value={cForm.owner} onChange={e=>setCF(p=>({...p,owner:e.target.value}))}><option value="both">Ambos</option><option value={memberA}>{memberA}</option><option value={memberB}>{memberB}</option></Select></Field>
          <Field label="Limite (R$)"><CurrencyInput value={cForm.card_limit} onChange={v=>setCF(p=>({...p,card_limit:v}))}/></Field>
          <Field label="Dia fechamento"><Input type="number" placeholder="25" min={1} max={31} value={cForm.closing_day} onChange={e=>setCF(p=>({...p,closing_day:e.target.value}))}/></Field>
          <Field label="Dia vencimento"><Input type="number" placeholder="5"  min={1} max={31} value={cForm.due_day}     onChange={e=>setCF(p=>({...p,due_day:e.target.value}))}/></Field>
        </div>
        <Btn onClick={addCard} style={{ width:"100%" }}>Adicionar Cartão</Btn>
      </Card>

      {cards.data.length>0&&(
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
          {cards.data.map(c=>{
            const spent = cardTotal(c.id);
            const lim=Number(c.card_limit)||0; const u=lim>0?spent/lim:0;
            const uc=u>.8?C.danger:u>.5?C.warn:C.primary;
            const isOpen = expandCard[c.id];
            return (
              <div key={c.id} style={{ background:C.card, borderRadius:14, overflow:"hidden", border:`1px solid ${C.border}`, borderTop:`3px solid ${uc}` }}>
                {/* Linha compacta sempre visível */}
                <div onClick={()=>toggleCard(c.id)} style={{ padding:"11px 12px", cursor:"pointer" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:2 }}>
                    <div style={{ fontWeight:800, fontSize:12, color:C.text, lineHeight:1.3 }}>{c.name}</div>
                    <button onClick={e=>{e.stopPropagation();delCard(c.id,c.name);}} style={{ background:"none", border:"none", cursor:"pointer", color:C.muted, padding:14, margin:-14, lineHeight:1, display:"flex", alignItems:"center" }}>{UI.trash}</button>
                  </div>
                  <div style={{ fontSize:12, color:C.muted, marginBottom:6 }}>{c.bank} · {c.owner==="both"?"Ambos":c.owner}</div>
                  <div style={{ fontWeight:900, fontSize:15, color:uc, marginBottom:4 }}>{fmt(spent)}</div>
                  {lim>0&&<ProgressBar value={spent} max={lim} color={uc} height={4}/>}
                  <div style={{ fontSize:12, color:C.muted, marginTop:4 }}>{isOpen?"Ocultar":"Detalhes"}</div>
                </div>
                {/* Detalhes expandidos */}
                {isOpen&&(
                  <div style={{ padding:"0 12px 12px", borderTop:`1px solid ${C.border}` }}>
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginTop:10 }}>
                      {[[" Limite",fmt(lim)],[" Fecha",`dia ${c.closing_day||"—"}`],[" Vence",`dia ${c.due_day||"—"}`],[" Uso",lim>0?`${(u*100).toFixed(0)}%`:"—"]].map(([l,v])=>(
                        <div key={l}><div style={{ fontSize:9, color:C.muted, fontWeight:700, textTransform:"uppercase" }}>{l}</div><div style={{ fontSize:12, fontWeight:700, color:C.text }}>{v}</div></div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Botões de ação */}
      {cards.data.length>0&&(
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          <Btn onClick={()=>setAdding(adding==="tx"?null:"tx")} style={{ width:"100%" }}>Lançamento avulso</Btn>
          <Btn onClick={()=>setAdding(adding==="plan"?null:"plan")} variant="ghost" style={{ width:"100%" }}>Compra parcelada</Btn>
        </div>
      )}

      {/* Formulário: Lançamento avulso */}
      {adding==="tx"&&cards.data.length>0&&(
        <Card>
          <STitle>Novo Lançamento Avulso</STitle>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14 }}>
            <Field label="Cartão"><Select value={tForm.card_id} onChange={e=>setTF(p=>({...p,card_id:e.target.value}))}><option value="">Selecione…</option>{cards.data.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
            <Field label="Categoria"><Select value={tForm.category} onChange={e=>setTF(p=>({...p,category:e.target.value}))}>{Object.entries(CATS).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</Select></Field>
            <Field label="Descrição" span={2}><Input placeholder="Ex: iFood, Amazon…" value={tForm.description} onChange={e=>setTF(p=>({...p,description:e.target.value}))}/></Field>
            <Field label="Valor (R$)"><CurrencyInput value={tForm.amount} onChange={v=>setTF(p=>({...p,amount:v}))}/></Field>
            <SplitPicker form={tForm} set={pp=>setTF(x=>({...x,...pp}))} memberA={memberA} memberB={memberB} amount={tForm.amount}/>
            <Field label="Data"><Input type="date" value={tForm.transaction_date} onChange={e=>setTF(p=>({...p,transaction_date:e.target.value}))}/></Field>
          </div>
          <Btn onClick={addTx} style={{ width:"100%" }}>Adicionar à Fatura</Btn>
        </Card>
      )}

      {/* Formulário: Compra parcelada */}
      {adding==="plan"&&cards.data.length>0&&(
        <Card style={{ border:`2px solid ${C.primary}` }}>
          <STitle>Nova Compra Parcelada</STitle>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14 }}>
            <Field label="Cartão"><Select value={pForm.card_id} onChange={e=>setPF(p=>({...p,card_id:e.target.value}))}><option value="">Selecione…</option>{cards.data.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
            <Field label="Categoria"><Select value={pForm.category} onChange={e=>setPF(p=>({...p,category:e.target.value}))}>{Object.entries(CATS).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</Select></Field>
            <Field label="Descrição" span={2}><Input placeholder="Ex: TV Samsung, Zara, Nike…" value={pForm.description} onChange={e=>setPF(p=>({...p,description:e.target.value}))}/></Field>
            <Field label="Nº de parcelas"><Input type="number" placeholder="Ex: 12" min={2} max={48} value={pForm.total_installments} onChange={e=>setPF(p=>({...p,total_installments:e.target.value}))}/></Field>
            <SplitPicker form={pForm} set={pp=>setPF(x=>({...x,...pp}))} memberA={memberA} memberB={memberB} amount={pForm.firstAmount}/>
            <Field label="Valor 1ª parcela (R$)"><CurrencyInput value={pForm.firstAmount} onChange={v=>setPF(p=>({...p,firstAmount:v}))}/></Field>
            <Field label="Demais parcelas (R$)"><CurrencyInput value={pForm.recurAmount} onChange={v=>setPF(p=>({...p,recurAmount:v}))}/></Field>
            <Field label="Mês da 1ª parcela">
              <Select value={pForm.first_month} onChange={e=>setPF(p=>({...p,first_month:Number(e.target.value)}))}>
                {MONTHS_FULL.map((m,i)=><option key={i} value={i}>{m}</option>)}
              </Select>
            </Field>
            <Field label="Ano">
              <Input type="number" min={2024} max={2035} value={pForm.first_year} onChange={e=>setPF(p=>({...p,first_year:Number(e.target.value)}))}/>
            </Field>
            <div style={{ gridColumn:"1/-1", background:C.pLight, borderRadius:10, padding:"8px 14px", fontSize:12, color:C.primary }}>
              💡 Deixe "Demais parcelas" em branco se todas forem iguais. Compra feita hoje que só aparece em novembro? Selecione novembro acima.
            </div>
          </div>
          <Btn onClick={addPlan} style={{ width:"100%" }}>Criar Parcelamento</Btn>
        </Card>
      )}

      {(mTxs.length>0||mInst.length>0)&&(
        <Card>
          <STitle>Fatura — {MONTHS_FULL[month]} {year}</STitle>
          {cards.data.map(c=>{
            const txs_c  = mTxs.filter(t=>t.card_id===c.id).sort((a,b)=>b.transaction_date.localeCompare(a.transaction_date));
            const inst_c = mInst.filter(i=>i.card_id===c.id);
            const tot    = cardTotal(c.id);
            if(!txs_c.length&&!inst_c.length) return null;
            const isOpen = expandFatura[c.id] !== false; // default open
            return (
              <div key={c.id} style={{ marginBottom:14 }}>
                {/* Header do cartão — clicável para colapsar */}
                <div onClick={()=>toggleFatura(c.id)} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", paddingBottom:6, borderBottom:`1.5px solid ${C.border}`, cursor:"pointer", marginBottom:isOpen?8:0 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span style={{ display:"flex", alignItems:"center", color:C.primary }}>{UI.card}</span>
                    <span style={{ fontWeight:800, fontSize:14, color:C.primary }}>{c.name}</span>
                    <span style={{ fontSize:12, color:C.muted }}>({txs_c.length+inst_c.length} itens)</span>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span style={{ fontWeight:800, fontSize:14, color:C.danger }}>{fmt(tot)}</span>
                    <span style={{ fontSize:12, color:C.muted }}>{isOpen?"▲":"▼"}</span>
                  </div>
                </div>
                {isOpen&&(
                  <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
                    {txs_c.map(t=>{
                      const cat=CATS[t.category]||{};
                      return <div key={t.id} style={{ display:"flex", alignItems:"center", gap:9, padding:"8px 11px", border:`1.5px solid ${C.border}`, borderRadius:10 }}>
                        <CatDot color={cat.color} size={14}/>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:13, fontWeight:700 }}>{t.description}</div>
                          <div style={{ fontSize:12, color:C.muted }}>{t.transaction_date} · {splitText(t.split_type,t.split_member,t.split_pct,memberA,memberB)}</div>
                        </div>
                        <div style={{ fontWeight:800, fontSize:14 }}>{fmt(t.amount)}</div>
                        <button onClick={()=>askConfirm(`Excluir "${t.description}"?`, ()=>txs.remove(t.id))} style={{ background:"none", border:`1.5px solid ${C.dLight}`, borderRadius:8, width:44, height:44, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>{UI.trash}</button>
                      </div>;
                    })}
                    {inst_c.map(i=>{
                      const cat=CATS[i.plan?.category]||{};
                      return <div key={i.id} style={{ display:"flex", alignItems:"center", gap:9, padding:"8px 11px", border:`1.5px solid ${C.pBorder}`, borderRadius:10, background:C.pLight }}>
                        <CatDot color={cat.color} size={14}/>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:13, fontWeight:700 }}>
                            {i.plan?.description}
                            <span style={{ fontSize:12, background:C.primary, color:C.onPrimary, borderRadius:6, padding:"2px 6px", marginLeft:6 }}>{i.installment_number}/{i.total_installments}</span>
                          </div>
                          <div style={{ fontSize:12, color:C.muted }}>Parcela · {splitText(i.plan?.split_type,i.plan?.split_member,i.plan?.split_pct,memberA,memberB)}</div>
                        </div>
                        <div style={{ fontWeight:800, fontSize:14, marginRight:4 }}>{fmt(i.amount)}</div>
                        <button onClick={()=>askConfirm(`Cancelar parcelamento "${i.plan?.description}"?`, ()=>instHook.cancelPlan(i.plan_id), "As parcelas futuras serão removidas.")} style={{ background:"none", border:`1.5px solid ${C.pBorder}`, borderRadius:8, width:44, height:44, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{UI.trash}</button>
                      </div>;
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </Card>
      )}

      {activePlans.length>0&&(
        <Card>
          {/* Header colapsável dos parcelamentos */}
          <div onClick={()=>setShowInstall(p=>!p)} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", cursor:"pointer", marginBottom:showInstall?14:0 }}>
            <STitle style={{ margin:0 }}>Parcelamentos Ativos <span style={{ color:C.primary }}>({activePlans.length})</span></STitle>
            <span style={{ fontSize:13, color:C.muted, display:"flex", alignItems:"center", gap:3 }}>{showInstall?UI.up:UI.down}{showInstall?"Recolher":"Ver todos"}</span>
          </div>
          {showInstall&&(
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {activePlans.map(p=>{
              const allInst   = instHook.installments.data.filter(i=>i.plan_id===p.id);
              const ref       = year*12+month;
              const remaining = allInst.filter(i=>(i.year*12+i.month)>=ref).length;
              const paid_c    = allInst.length - remaining;
              const cat       = CATS[p.category]||{};
              return (
                <div key={p.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"11px 14px", border:`1.5px solid ${C.border}`, borderRadius:12, background:C.soft }}>
                  <span style={{ display:"flex", alignItems:"center" }}><CatDot color={cat.color} size={16}/></span>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:700, fontSize:14 }}>{p.description}</div>
                    <div style={{ fontSize:12, color:C.muted, marginBottom:4 }}>
                      {cards.data.find(c=>c.id===p.card_id)?.name} · {paid_c}/{p.total_installments} pagas · {remaining} restantes
                    </div>
                    <ProgressBar value={paid_c} max={p.total_installments} color={C.primary} height={5}/>
                  </div>
                  <button onClick={()=>askConfirm(`Cancelar parcelamento "${p.description}"?`, ()=>instHook.cancelPlan(p.id), "As parcelas futuras serão removidas.")} style={{ background:"none", border:`1.5px solid ${C.dLight}`, borderRadius:8, width:44, height:44, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>{UI.trash}</button>
                </div>
              );
            })}
          </div>
          )}
        </Card>
      )}

      {cards.data.length===0&&<Card><Empty msg="Nenhum cartão cadastrado."/></Card>}
      {confirmEl}
    </div>
  );
}

// ─── METAS ────────────────────────────────────────────────────────────────────
function MetasTab({ goals, active, mExp, month, year }) {
  const blank = { name:"", icon:"", target_amount:"", current_amount:"0", deadline:"" };
  const [form, setForm]   = useState(blank);
  const [depId, setDepId] = useState(null);
  const [dep,   setDep]   = useState("");
  const [saveErr, setSaveErr] = useState("");
  const [confirmEl, askConfirm] = useConfirm();

  const fixedT = active.reduce((a,b)=>a+Number(b.amount),0);
  const varT   = mExp.filter(e=>e.pay_method!=="ticket").reduce((a,e)=>a+Number(e.amount),0);
  const est    = fixedT + varT;

  const add = async () => {
    if(!form.name||!form.target_amount) return;
    const { error } = await goals.insert({
      name: form.name,
      icon: form.icon || "💰",
      target_amount: Number(form.target_amount),
      current_amount: Number(form.current_amount) || 0,
      deadline: form.deadline || null,   // prazo vazio = NULL (o banco recusa "" em coluna de data)
    });
    if (error) { setSaveErr("Não foi possível criar a meta: " + (error.message || "erro desconhecido")); return; }
    setSaveErr("");
    setForm(blank);
  };

  const deposit = async id => {
    const a=Number(dep); if(!a)return;
    const g=goals.data.find(x=>x.id===id);
    await goals.update(id,{current_amount:(Number(g.current_amount)||0)+a});
    setDep(""); setDepId(null);
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:18 }}>
      {est>0&&(
        <div style={{ background:`linear-gradient(135deg,${C.header},${C.grad2})`, borderRadius:18, padding:"20px 18px", color:"#fff" }}>
          <div style={{ fontWeight:900, fontSize:16, marginBottom:6, textAlign:"center" }}>Reserva de Emergência Recomendada</div>
          <p style={{ margin:"0 0 16px", opacity:.85, fontSize:13, textAlign:"center" }}>Com gastos mensais estimados de <strong>{fmt(est)}</strong>:</p>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
            {[["3 meses\n(mínimo)",est*3],["6 meses\n(ideal)",est*6]].map(([l,v])=>(
              <div key={l} style={{ background:"rgba(255,255,255,.15)", borderRadius:14, padding:"14px 12px", textAlign:"center" }}>
                <div style={{ fontSize:12, opacity:.8, fontWeight:700, textTransform:"uppercase", letterSpacing:".05em", marginBottom:6, whiteSpace:"pre-line", lineHeight:1.3 }}>{l}</div>
                <div style={{ fontSize:20, fontWeight:900, letterSpacing:"-.02em" }}>{fmt(v)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      <Card>
        <STitle>Nova Meta</STitle>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14 }}>
          <div style={{ gridColumn:"1/-1" }}><Field label="Nome da meta"><Input placeholder="Ex: Reserva de emergência, Viagem…" value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))}/></Field></div>
          <Field label="Valor alvo (R$)"><CurrencyInput value={form.target_amount} onChange={v=>setForm(p=>({...p,target_amount:v}))}/></Field>
          <Field label="Já guardaram (R$)"><CurrencyInput value={form.current_amount} onChange={v=>setForm(p=>({...p,current_amount:v}))}/></Field>
          <Field label="Prazo (opcional)" span={2}><Input type="date" value={form.deadline} onChange={e=>setForm(p=>({...p,deadline:e.target.value}))}/></Field>
        </div>
        {saveErr && <div style={{ color:C.dText, background:C.dSoft, border:`1.5px solid ${C.dBorder}`, borderRadius:10, padding:"10px 12px", fontSize:13, fontWeight:600, marginBottom:12 }}>{saveErr}</div>}
        <Btn onClick={add} style={{ width:"100%" }}>Criar Meta</Btn>
      </Card>

      {goals.data.length===0?<Card><Empty msg="Nenhuma meta criada ainda."/></Card>:goals.data.map(g=>{
        const cur=Number(g.current_amount)||0; const tgt=Number(g.target_amount)||1;
        const pct=Math.min(cur/tgt,1); const done=pct>=1;
        let daysLeft=null, dc=C.success;
        if(g.deadline){ const d=Math.round((new Date(g.deadline)-new Date())/(864e5)); daysLeft=d; dc=d<30?C.danger:d<90?C.warn:C.success; }
        return <Card key={g.id} style={{ border:done?`2px solid ${C.success}`:`1.5px solid ${C.border}` }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:12 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <span style={{ display:"flex", alignItems:"center", color:C.primary }}><IS w={28} h={28} sw={1.6}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></IS></span>
              <div>
                <div style={{ fontWeight:900, fontSize:16 }}>{g.name} {done&&<span style={{color:C.success,display:"inline-flex",verticalAlign:"middle",marginLeft:4}}>{UI.check}</span>}</div>
                {g.deadline&&<div style={{ fontSize:12, color:dc, fontWeight:600 }}>{daysLeft!==null&&(daysLeft>0?`${daysLeft} dias`:daysLeft===0?"Hoje!":"Vencido")} — {new Date(g.deadline).toLocaleDateString("pt-BR")}</div>}
              </div>
            </div>
            <button onClick={()=>askConfirm(`Excluir meta "${g.name}"?`, ()=>goals.remove(g.id))} style={{ background:"none", border:`1.5px solid ${C.dLight}`, borderRadius:8, width:44, height:44, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>{UI.trash}</button>
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, marginBottom:8 }}>
            <span>Guardado: <strong style={{ color:C.primary }}>{fmt(cur)}</strong></span>
            <span>Meta: <strong>{fmt(tgt)}</strong></span>
            <span style={{ fontWeight:900, color:done?C.success:C.primary }}>{(pct*100).toFixed(1)}%</span>
          </div>
          <ProgressBar value={cur} max={tgt} color={done?C.success:C.primary} height={12}/>
          {!done&&<div style={{ fontSize:12, color:C.muted, marginTop:6 }}>Faltam {fmt(tgt-cur)}</div>}
          <div style={{ marginTop:12 }}>
            {depId===g.id
              ? <div style={{ display:"flex", gap:8 }}><CurrencyInput value={dep} onChange={setDep} style={{ flex:1 }}/><Btn onClick={()=>deposit(g.id)}>Salvar</Btn><Btn variant="ghost" onClick={()=>{setDepId(null);setDep("");}}>Cancelar</Btn></div>
              : <Btn variant="ghost" onClick={()=>setDepId(g.id)} style={{ width:"100%" }}>Registrar Depósito</Btn>
            }
          </div>
        </Card>;
      })}
      {confirmEl}
    </div>
  );
}

// ─── BILL ITEM (helper para ContasTab) ───────────────────────────────────────
function BillItem({ b, marking, setMarking, interest, setInterest, confirmMark, markErr, billPay, dayNow }) {
  const [confirmEl, askConfirm] = useConfirm();
  const STATUS_CFG = {
    pending:  { label:"Pendente",        color:C.warn, bg:C.wSoft },
    paid:     { label:"Pago",            color:C.success, bg:C.sSoft },
    paid_late:{ label:"Pago c/ atraso",  color:C.warn, bg:C.wSoft },
  };
  const SRC_ICON = { fixed_bill:"Fixa", credit_card:"Cartão", manual:"Avulsa" };
  const st  = STATUS_CFG[b.status] || STATUS_CFG.pending;
  const isM = marking?.id === b.id;

  // Rótulo de vencimento contextual
  const dueLabel = (() => {
    if (!b.due_day) return "Sem vencimento";
    if (b.status !== "pending") return `Venceu dia ${b.due_day}`;
    const diff = b.due_day - dayNow;
    if (diff < 0)  return `Venceu há ${Math.abs(diff)} dia${Math.abs(diff)>1?"s":""}`;
    if (diff === 0) return "Vence hoje!";
    if (diff === 1) return "Vence amanhã";
    return `Vence dia ${b.due_day}`;
  })();

  const borderColor = b.status==="pending" && b.due_day && b.due_day < dayNow
    ? C.dBorder : C.border;

  return (
    <div style={{ border:`1.5px solid ${borderColor}`, background:st.bg, borderRadius:14, padding:"12px 14px" }}>
      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
        <span style={{ fontSize:12, fontWeight:700, color:C.sub, background:C.pLight, borderRadius:6, padding:"2px 5px", flexShrink:0 }}>{SRC_ICON[b.source_type]||"···"}</span>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontWeight:700, fontSize:14 }}>{b.name}</div>
          <div style={{ fontSize:12, color:C.sub, marginTop:1 }}>
            {dueLabel}
            {b.status==="paid_late"&&b.interest_amount>0&&<span style={{ color:C.danger, fontWeight:600 }}> · Juros: {fmt(b.interest_amount)}</span>}
            {b.status!=="pending"&&b.expected_amount!=null&&Math.abs(b.amount-Number(b.expected_amount))>=0.005&&(()=>{ const d=b.amount-Number(b.expected_amount); return <span style={{ color:d>0?C.danger:C.success, fontWeight:600 }}> · {d>0?"+":"−"}{fmt(Math.abs(d))} vs previsto</span>; })()}
          </div>
        </div>
        <div style={{ textAlign:"right", minWidth:90 }}>
          <div style={{ fontWeight:900, fontSize:15 }}>{b.amount?fmt(b.amount):"—"}</div>
          <div style={{ fontSize:12, fontWeight:700, color:st.color }}>{st.label}{b.isVariable&&b.status==="pending"?" · estimado":""}</div>
        </div>
      </div>
      {b.status==="pending"&&!isM&&(
        <div style={{ display:"flex", gap:8, marginTop:10 }}>
          <Btn onClick={()=>setMarking({id:b.id,mode:"paid",real:b.isVariable?String(b.amount):null})} style={{ flex:1, padding:"12px 0", minHeight:44, fontSize:14 }}>Marcar pago</Btn>
          <Btn onClick={()=>setMarking({id:b.id,mode:"paid_late",real:b.isVariable?String(b.amount):null})} variant="ghost" style={{ flex:1, padding:"12px 0", minHeight:44, fontSize:14, color:C.warn, borderColor:C.warn }}>Com atraso</Btn>
        </div>
      )}
      {isM&&(
        <div style={{ marginTop:10, background:C.panel, borderRadius:10, padding:"12px 14px" }}>
          {marking.real!=null&&<Field label="Valor real da conta (R$)" span={2}><CurrencyInput value={marking.real} onChange={v=>setMarking({...marking,real:v})} style={{ marginBottom:10 }}/></Field>}
          {marking.mode==="paid_late"&&<Field label="Juros pagos (R$)" span={2}><CurrencyInput value={interest} onChange={setInterest} placeholder="0,00" style={{ marginBottom:10 }}/></Field>}
          {markErr && <div style={{ color:C.dText, background:C.dSoft, border:`1.5px solid ${C.dBorder}`, borderRadius:8, padding:"8px 10px", fontSize:12, fontWeight:600, marginBottom:10 }}>{markErr}</div>}
          <div style={{ display:"flex", gap:8 }}>
            <Btn onClick={confirmMark} style={{ flex:1, padding:"12px 0", minHeight:44, fontSize:14 }}>{marking.mode==="paid"?"Confirmar pago":"Confirmar atraso"}</Btn>
            <Btn variant="ghost" onClick={()=>{setMarking(null);setInterest("");}} style={{ padding:"8px 14px", fontSize:13 }}>Cancelar</Btn>
          </div>
        </div>
      )}
      {b.status!=="pending"&&<button onClick={()=>billPay.markPending(b.id)} style={{ background:"none", border:"none", color:C.sub, fontSize:12, cursor:"pointer", marginTop:6, padding:"12px 6px", textDecoration:"underline", fontFamily:"inherit" }}>Desfazer pagamento</button>}
      {b.source_type==="manual"&&<button onClick={()=>askConfirm(`Remover "${b.name}"?`, ()=>billPay.remove(b.id))} style={{ background:"none", border:"none", color:C.muted, fontSize:12, cursor:"pointer", marginTop:4, textDecoration:"underline", fontFamily:"inherit", display:"block" }}>Remover</button>}
      {confirmEl}
    </div>
  );
}

// ─── CONTAS A PAGAR ───────────────────────────────────────────────────────────
function ContasTab({ billPay, bills, cards, txs, month, year, mTxs, mInst }) {
  const [newName,    setNewName]    = useState("");
  const [newAmt,     setNewAmt]     = useState("");
  const [newDueDay,  setNewDueDay]  = useState("");
  const [marking,    setMarking]    = useState(null);
  const [interest,   setInterest]   = useState("");
  const [markErr,    setMarkErr]    = useState("");
  const [generated,  setGenerated]  = useState(false);
  const [showPagas,  setShowPagas]  = useState(false);

  // Calcula valor real da fatura do cartão (dinâmico)
  const realCardAmount = (cardId) => {
    const txTotal   = (mTxs||[]).filter(t=>t.card_id===cardId).reduce((s,t)=>s+Number(t.amount||0),0);
    const instTotal = (mInst||[]).filter(i=>i.card_id===cardId).reduce((s,i)=>s+Number(i.amount||0),0);
    return txTotal + instTotal;
  };

  const enrichedBills = (billPay.forPeriod(month, year) || []).map(b => ({
    ...b,
    amount: b.source_type === "credit_card" ? realCardAmount(b.source_id) : Number(b.amount || 0),
    isVariable: b.source_type === "fixed_bill" && !!(bills.data.find(x=>x.id===b.source_id)?.is_variable),
  }));

  const allBills  = enrichedBills.filter(b => b.amount > 0).sort((a,b) => (a.due_day||99)-(b.due_day||99));
  const zeroBills = enrichedBills.filter(b => b.amount === 0);

  const dayNow = new Date().getDate();

  // ── 4 grupos de prioridade ──────────────────────────────────────────────────
  const vencidas  = allBills.filter(b => b.status==="pending" && b.due_day && b.due_day < dayNow);
  const proximos7 = allBills.filter(b => b.status==="pending" && b.due_day && b.due_day >= dayNow && b.due_day <= dayNow+7);
  const maisLate  = allBills.filter(b => b.status==="pending" && (!b.due_day || b.due_day > dayNow+7));
  const pagas     = allBills.filter(b => b.status !== "pending");

  useEffect(() => {
    if (!generated && billPay.data !== undefined && !billPay.loading) {
      billPay.autoGenerate(bills.data, cards.data, txs.data, month, year).then(()=>setGenerated(true));
    }
  }, [billPay.loading, month, year]);
  useEffect(() => { setGenerated(false); }, [month, year]);

  const totalEsperado = allBills.reduce((s,b)=>s+b.amount,0);
  const totalPago     = pagas.reduce((s,b)=>s+b.amount,0);
  const totalPendente = [...vencidas,...proximos7,...maisLate].reduce((s,b)=>s+b.amount,0);
  const totalPrevisto = allBills.reduce((s,b)=>s+(b.expected_amount!=null?Number(b.expected_amount):b.amount),0);
  const variacao      = totalEsperado - totalPrevisto;
  const totalJuros    = enrichedBills.filter(b=>b.status==="paid_late").reduce((s,b)=>s+Number(b.interest_amount||0),0);

  const confirmMark = async () => {
    if (!marking) return;
    setMarkErr("");
    let real;
    if (marking.real != null) {
      real = Number(marking.real);
      if (!(real > 0)) { setMarkErr("Informe o valor real da conta."); return; }
    }
    const res = marking.mode==="paid"
      ? await billPay.markPaid(marking.id, real)
      : await billPay.markPaidLate(marking.id, interest, real);
    // Antes o erro era ignorado e o painel fechava como se tivesse salvado
    if (res?.error) { setMarkErr("Não foi possível salvar: " + (res.error.message || "erro desconhecido")); return; }
    setMarking(null); setInterest("");
  };

  const addManual = async () => {
    if (!newName) return;
    await billPay.insert({ name:newName, amount:newAmt?Number(newAmt):null, due_day:newDueDay?Number(newDueDay):null, status:"pending", source_type:"manual", month, year });
    setNewName(""); setNewAmt(""); setNewDueDay("");
  };

  // Helper: cabeçalho de grupo
  const GroupHeader = ({ label, count, total, color }) => (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginTop:4, marginBottom:6 }}>
      <div style={{ display:"flex", alignItems:"center", gap:6 }}>
        <div style={{ width:8, height:8, borderRadius:"50%", background:color, flexShrink:0 }}/>
        <span style={{ fontSize:12, fontWeight:700, color, textTransform:"uppercase", letterSpacing:".06em" }}>{label}</span>
        <span style={{ fontSize:12, color:C.muted }}>({count})</span>
      </div>
      {total > 0 && <span style={{ fontSize:12, fontWeight:700, color }}>{fmt(total)}</span>}
    </div>
  );

  const openMarking = (v) => { setMarkErr(""); setMarking(v); };
  const itemProps = { marking, setMarking: openMarking, interest, setInterest, confirmMark, markErr, billPay, dayNow };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:18 }}>

      {/* Resumo do mês */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Card style={{ borderTop:`4px solid ${C.primary}`, padding:"14px 16px" }}>
          <div style={{ fontSize:12, color:C.sub, fontWeight:700, textTransform:"uppercase", marginBottom:4 }}>Total esperado</div>
          <div style={{ fontSize:20, fontWeight:900, color:C.primary }}>{fmt(totalEsperado)}</div>
          {Math.abs(variacao)>=0.005&&<div style={{ fontSize:12, color:C.sub, marginTop:2 }}>Previsto {fmt(totalPrevisto)} · <span style={{ color:variacao>0?C.danger:C.success, fontWeight:700 }}>{variacao>0?"+":"−"}{fmt(Math.abs(variacao))}</span></div>}
        </Card>
        <Card style={{ borderTop:`4px solid ${C.success}`, padding:"14px 16px" }}>
          <div style={{ fontSize:12, color:C.sub, fontWeight:700, textTransform:"uppercase", marginBottom:4 }}>Já pago</div>
          <div style={{ fontSize:20, fontWeight:900, color:C.success }}>{fmt(totalPago)}</div>
        </Card>
        <Card style={{ borderTop:`4px solid ${C.warn}`, padding:"14px 16px" }}>
          <div style={{ fontSize:12, color:C.sub, fontWeight:700, textTransform:"uppercase", marginBottom:4 }}>Pendente</div>
          <div style={{ fontSize:20, fontWeight:900, color:C.warn }}>{fmt(totalPendente)}</div>
        </Card>
        <Card style={{ borderTop:`4px solid ${C.danger}`, padding:"14px 16px" }}>
          <div style={{ fontSize:12, color:C.sub, fontWeight:700, textTransform:"uppercase", marginBottom:4 }}>Juros pagos</div>
          <div style={{ fontSize:20, fontWeight:900, color:totalJuros>0?C.danger:C.muted }}>{fmt(totalJuros)}</div>
        </Card>
      </div>

      {/* Lista agrupada */}
      <Card>
        <STitle>{MONTHS_FULL[month]} {year}</STitle>
        {allBills.length===0
          ? <Empty msg="Carregando contas… abra a aba novamente se demorar." />
          : <div style={{ display:"flex", flexDirection:"column", gap:10 }}>

            {/* Vencidas */}
            {vencidas.length>0&&(
              <>
                <GroupHeader label="Vencidas" count={vencidas.length} total={vencidas.reduce((s,b)=>s+b.amount,0)} color={C.danger}/>
                {vencidas.map(b=><BillItem key={b.id} b={b} {...itemProps}/>)}
              </>
            )}

            {/* Próximos 7 dias */}
            {proximos7.length>0&&(
              <>
                <GroupHeader label="Próximos 7 dias" count={proximos7.length} total={proximos7.reduce((s,b)=>s+b.amount,0)} color={C.warn}/>
                {proximos7.map(b=><BillItem key={b.id} b={b} {...itemProps}/>)}
              </>
            )}

            {/* Mais tarde */}
            {maisLate.length>0&&(
              <>
                <GroupHeader label="Mais tarde" count={maisLate.length} total={maisLate.reduce((s,b)=>s+b.amount,0)} color={C.muted}/>
                {maisLate.map(b=><BillItem key={b.id} b={b} {...itemProps}/>)}
              </>
            )}

            {/* Pagas — colapsável */}
            {pagas.length>0&&(
              <>
                <button onClick={()=>setShowPagas(p=>!p)}
                  style={{ display:"flex", alignItems:"center", justifyContent:"space-between", background:"none", border:"none", cursor:"pointer", fontFamily:"inherit", width:"100%", padding:"4px 0", marginTop:4 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <div style={{ width:8, height:8, borderRadius:"50%", background:C.success }}/>
                    <span style={{ fontSize:12, fontWeight:700, color:C.success, textTransform:"uppercase", letterSpacing:".06em" }}>Pagas</span>
                    <span style={{ fontSize:12, color:C.muted }}>({pagas.length})</span>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span style={{ fontSize:12, fontWeight:700, color:C.success }}>{fmt(totalPago)}</span>
                    <span style={{ color:C.muted, display:"flex" }}>{showPagas?UI.up:UI.down}</span>
                  </div>
                </button>
                {showPagas&&pagas.map(b=><BillItem key={b.id} b={b} {...itemProps}/>)}
              </>
            )}

          </div>
        }
        {zeroBills.length>0&&(
          <div style={{ marginTop:12, paddingTop:12, borderTop:`1px solid ${C.border}`, fontSize:12, color:C.muted, textAlign:"center" }}>
            {zeroBills.length} fatura(s) zerada(s) oculta(s): {zeroBills.map(b=>b.name).join(", ")}
          </div>
        )}
      </Card>

      {/* Adicionar conta avulsa */}
      <Card>
        <STitle>Adicionar Conta Avulsa</STitle>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14 }}>
          <Field label="Nome da conta" span={2}>
            <Input placeholder="Ex: Conta de água, Boleto..." value={newName} onChange={e=>setNewName(e.target.value)} />
          </Field>
          <Field label="Valor (R$)">
            <CurrencyInput value={newAmt} onChange={setNewAmt} />
          </Field>
          <Field label="Dia de vencimento">
            <Input type="number" placeholder="Ex: 15" min={1} max={31} value={newDueDay} onChange={e=>setNewDueDay(e.target.value)} />
          </Field>
        </div>
        <Btn onClick={addManual} style={{ width:"100%" }}>Adicionar</Btn>
      </Card>
    </div>
  );
}

// ─── DÍVIDAS ─────────────────────────────────────────────────────────────────
const DEBT_TYPES = {
  credit_card: { label:"Cartão Rotativo" },
  loan:        { label:"Empréstimo"      },
  financing:   { label:"Financiamento"   },
};
const AMORT_TYPES = {
  price:     "Price (parcela fixa)",
  sac:       "SAC (parcela decrescente)",
  revolving: "Rotativo (sem prazo fixo)",
};

function DiviTab({ debtHook, memberA, memberB }) {
  const blank = {
    name:"", debt_type:"loan", creditor:"", member_name:memberA,
    split_type:"half", split_member:"", split_pct:"", original_amount:"", current_balance:"",
    monthly_payment:"", total_installments:"", paid_installments:"0",
    start_date:today(), notes:"",
    // avançado
    interest_rate:"", rate_type:"monthly", amortization_type:"price",
  };
  const [form,        setForm]       = useState(blank);
  const [advMode,     setAdvMode]    = useState(false);  // toggle Simples / Avançado
  const [adding,      setAdding]     = useState(false);
  const [expand,      setExpand]     = useState(null);
  const [paying,      setPaying]     = useState(null);
  const [payAmt,      setPayAmt]     = useState("");
  const [showAll,     setShowAll]    = useState({});
  const [submitError, setSubmitError]= useState(null);
  const [saving,      setSaving]     = useState(false);
  const [confirmEl, askConfirm] = useConfirm();

  const f = k => v => setForm(p=>({...p,[k]:v}));

  const canSubmit = advMode
    ? form.name && form.original_amount && form.current_balance && form.interest_rate && form.total_installments
    : form.name && form.original_amount && form.current_balance && form.monthly_payment;

  const addDebt = async () => {
    if (!canSubmit || saving) return;
    setSubmitError(null);
    setSaving(true);

    let pmt, interest_rate, rate_type, amortization_type, total_installments;

    if (advMode) {
      pmt = debtHook.computeMonthlyPayment({
        ...form,
        interest_rate:      Number(form.interest_rate),
        original_amount:    Number(form.original_amount),
        current_balance:    Number(form.current_balance),
        total_installments: Number(form.total_installments) || 0,
        paid_installments:  Number(form.paid_installments) || 0,
      });
      interest_rate      = Number(form.interest_rate);
      rate_type          = form.rate_type;
      amortization_type  = form.amortization_type;
      total_installments = form.amortization_type === "revolving" ? null : Number(form.total_installments);
    } else {
      pmt               = Number(form.monthly_payment);
      interest_rate     = null;
      rate_type         = null;
      amortization_type = null;
      total_installments = Number(form.total_installments) || null;
    }

    const { error } = await debtHook.debts.insert({
      name:              form.name,
      debt_type:         form.debt_type,
      creditor:          form.creditor,
      member_name:       form.member_name,
      split_type:        form.split_type,
      ...(form.split_type==="percent" ? { split_member: form.split_member, split_pct: Number(form.split_pct)||0 } : {}),
      original_amount:   Number(form.original_amount),
      current_balance:   Number(form.current_balance),
      monthly_payment:   pmt,
      total_installments,
      paid_installments: Number(form.paid_installments) || 0,
      start_date:        form.start_date,
      notes:             form.notes,
      interest_rate,
      rate_type,
      amortization_type,
      active:            true,
    });
    setSaving(false);
    if (error) { setSubmitError(error.message || "Erro ao salvar dívida"); return; }
    setForm(blank); setAdding(false);
  };

  const confirmPayment = async (debtId) => {
    const custom = payAmt ? Number(payAmt) : null;
    await debtHook.makePayment(debtId, custom);
    setPaying(null); setPayAmt("");
  };

  const activeDebts   = debtHook.debts.data.filter(d=>d.active);
  const inactiveDebts = debtHook.debts.data.filter(d=>!d.active);

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:18 }}>

      {/* Resumo */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        {[
          { label:"Total em Dívidas", value:fmt(debtHook.totalBalance),   color:C.danger  },
          { label:"Juros Pagos",       value:fmt(debtHook.totalJurosPaid), color:C.warn    },
          { label:"Valor Original",    value:fmt(debtHook.totalOriginal),  color:C.muted   },
          { label:"Já Quitado",        value:fmt(debtHook.totalOriginal-debtHook.totalBalance), color:C.success },
        ].map(({icon,label,value,color})=>(
          <Card key={label} style={{ borderTop:`4px solid ${color}`, padding:"14px 16px" }}>
            <div style={{ fontSize:12, color:C.sub, fontWeight:700, textTransform:"uppercase", marginBottom:4 }}>{icon} {label}</div>
            <div style={{ fontSize:20, fontWeight:900, color }}>{value}</div>
          </Card>
        ))}
      </div>

      {/* Barra de progresso geral */}
      {debtHook.totalOriginal>0&&(
        <Card>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8, fontSize:13 }}>
            <span style={{ fontWeight:700 }}>Progresso de Quitação Geral</span>
            <span style={{ color:C.success, fontWeight:800 }}>
              {((1-debtHook.totalBalance/debtHook.totalOriginal)*100).toFixed(1)}%
            </span>
          </div>
          <ProgressBar value={debtHook.totalOriginal-debtHook.totalBalance} max={debtHook.totalOriginal} color={C.success} height={12}/>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:C.muted, marginTop:6 }}>
            <span>Quitado: {fmt(debtHook.totalOriginal-debtHook.totalBalance)}</span>
            <span>Restante: {fmt(debtHook.totalBalance)}</span>
          </div>
        </Card>
      )}

      {/* Botão adicionar */}
      <Btn onClick={()=>setAdding(a=>!a)} style={{ width:"100%" }}>
        {adding?"Cancelar":"Cadastrar Nova Dívida"}
      </Btn>

      {/* Formulário de nova dívida */}
      {adding&&(
        <Card style={{ border:`2px solid ${C.primary}` }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
            <STitle style={{ margin:0 }}>Nova Dívida</STitle>
            {/* Toggle Simples / Avançado */}
            <div style={{ display:"flex", background:C.soft, borderRadius:10, padding:3 }}>
              {[["Simples",false],["Avançado",true]].map(([label,val])=>(
                <button key={label} onClick={()=>setAdvMode(val)} style={{
                  padding:"6px 14px", border:"none", borderRadius:8, fontSize:12, fontWeight:advMode===val?800:500,
                  cursor:"pointer", fontFamily:"inherit",
                  background:advMode===val?C.primary:"transparent",
                  color:advMode===val?C.onPrimary:C.muted,
                  transition:"all .15s",
                }}>{label}</button>
              ))}
            </div>
          </div>

          {/* Dica contextual */}
          <div style={{ fontSize:12, color:C.muted, background:C.soft, borderRadius:10, padding:"10px 14px", marginBottom:14, lineHeight:1.6 }}>
            {advMode
              ? "Modo Avançado: informe a taxa de juros e o sistema de amortização para calcular a projeção completa."
              : "Modo Simples: informe apenas o valor da parcela mensal. Sem necessidade de saber juros ou tabela Price/SAC."}
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14 }}>
            {/* Campos comuns */}
            <Field label="Nome" span={2}><Input placeholder="Ex: Financiamento Carro, Empréstimo Caixa…" value={form.name} onChange={e=>f("name")(e.target.value)}/></Field>
            <Field label="Tipo">
              <Select value={form.debt_type} onChange={e=>f("debt_type")(e.target.value)}>
                {Object.entries(DEBT_TYPES).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
              </Select>
            </Field>
            <Field label="Credor"><Input placeholder="Ex: Banco do Brasil…" value={form.creditor} onChange={e=>f("creditor")(e.target.value)}/></Field>
            <Field label="Responsável">
              <Select value={form.member_name} onChange={e=>f("member_name")(e.target.value)}>
                <option value={memberA}>{memberA}</option>
                <option value={memberB}>{memberB}</option>
                <option value="both">Ambos</option>
              </Select>
            </Field>
            <SplitPicker form={form} set={pp=>setForm(x=>({...x,...pp}))} memberA={memberA} memberB={memberB} amount={form.monthly_payment} showWho={false} specificLabel="Só o responsável"/>
            <Field label="Valor original (R$)"><CurrencyInput value={form.original_amount} onChange={f("original_amount")}/></Field>
            <Field label="Saldo devedor atual (R$)"><CurrencyInput value={form.current_balance} onChange={f("current_balance")}/></Field>

            {/* Modo Simples: parcela mensal digitada diretamente */}
            {!advMode&&(
              <Field label="Parcela mensal (R$)" span={2}>
                <CurrencyInput value={form.monthly_payment} onChange={f("monthly_payment")} placeholder="Quanto você paga por mês?"/>
              </Field>
            )}

            {/* Campos de parcelas — comuns */}
            {(!advMode||form.amortization_type!=="revolving")&&<>
              <Field label="Total de parcelas"><Input type="number" placeholder="Ex: 48" value={form.total_installments} onChange={e=>f("total_installments")(e.target.value)}/></Field>
              <Field label="Parcelas já pagas"><Input type="number" placeholder="Ex: 12" value={form.paid_installments} onChange={e=>f("paid_installments")(e.target.value)}/></Field>
            </>}

            {/* Modo Avançado: juros + amortização */}
            {advMode&&<>
              <Field label="Taxa de juros (%)">
                <Input type="number" placeholder="Ex: 3,5" step="0.01" value={form.interest_rate} onChange={e=>f("interest_rate")(e.target.value)}/>
              </Field>
              <Field label="Tipo de taxa">
                <Select value={form.rate_type} onChange={e=>f("rate_type")(e.target.value)}>
                  <option value="monthly">Mensal (% a.m.)</option>
                  <option value="annual">Anual (% a.a.)</option>
                </Select>
              </Field>
              <Field label="Sistema de amortização" span={2}>
                <Select value={form.amortization_type} onChange={e=>f("amortization_type")(e.target.value)}>
                  {Object.entries(AMORT_TYPES).map(([k,v])=><option key={k} value={k}>{v}</option>)}
                </Select>
              </Field>
            </>}

            <Field label="Data de início">
              <Input type="date" value={form.start_date} onChange={e=>f("start_date")(e.target.value)}/>
            </Field>
            <Field label="Observações" span={2}><Input placeholder="Opcional…" value={form.notes} onChange={e=>f("notes")(e.target.value)}/></Field>
          </div>
          {submitError&&(
            <div style={{ background:C.dSoft, border:`1.5px solid ${C.dBorder}`, borderRadius:10, padding:"10px 14px", marginBottom:12, color:C.danger, fontSize:13, fontWeight:600 }}>
              ⚠️ Erro ao salvar: {submitError}
            </div>
          )}
          <Btn onClick={addDebt} disabled={!canSubmit||saving} style={{ width:"100%", opacity:(canSubmit&&!saving)?1:0.5 }}>
            {saving?"Salvando…":"Cadastrar Dívida"}
          </Btn>
        </Card>
      )}

      {/* Lista de dívidas ativas */}
      {activeDebts.length>0&&(
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          {activeDebts.map(d=>{
            const dt      = DEBT_TYPES[d.debt_type]||{label:"Dívida"};
            const progress = Math.min((1-Number(d.current_balance)/Number(d.original_amount))*100,100);
            const next    = debtHook.nextPayment(d);
            const table   = expand===d.id ? generateAmortizationTable(d) : [];
            const showFull = showAll[d.id];
            const displayTable = showFull ? table : table.slice(0,6);
            const remaining = (d.total_installments||0)-(d.paid_installments||0);
            const isPayingThis = paying===d.id;

            return (
              <Card key={d.id} style={{ borderLeft:`5px solid ${C.danger}` }}>
                {/* Header */}
                <div style={{ display:"flex", alignItems:"flex-start", gap:10, marginBottom:12 }}>
                  <span style={{ display:"flex", alignItems:"center", color:C.danger }}><IS w={22} h={22} sw={1.8}><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></IS></span>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:900, fontSize:15 }}>{d.name}</div>
                    <div style={{ fontSize:12, color:C.muted }}>
                      {d.creditor&&<>{d.creditor} · </>}{dt.label} · {d.split_type==="percent"?splitText("percent",d.split_member,d.split_pct,memberA,memberB):(d.member_name==="both"?"Ambos":d.member_name)}
                    </div>
                  </div>
                  <Badge color={d.amortization_type ? C.danger : C.muted}>
                    {d.amortization_type ? AMORT_TYPES[d.amortization_type]?.split(" ")[0] : "Simples"}
                  </Badge>
                </div>

                {/* Progresso */}
                <div style={{ marginBottom:12 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, marginBottom:5 }}>
                    <span style={{ color:C.muted }}>Quitação</span>
                    <span style={{ fontWeight:800, color:C.success }}>{progress.toFixed(1)}%</span>
                  </div>
                  <ProgressBar value={Number(d.original_amount)-Number(d.current_balance)} max={Number(d.original_amount)} color={C.success} height={10}/>
                </div>

                {/* Valores */}
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:14 }}>
                  {[
                    ["Saldo Devedor", fmt(d.current_balance), C.danger],
                    ["Valor Original", fmt(d.original_amount), C.muted],
                    ["Parcela Mensal", fmt(d.monthly_payment), C.text],
                  ].map(([l,v,c])=>(
                    <div key={l} style={{ background:C.soft, borderRadius:10, padding:"8px 10px" }}>
                      <div style={{ fontSize:9, color:C.muted, fontWeight:700, textTransform:"uppercase", marginBottom:2 }}>{l}</div>
                      <div style={{ fontSize:13, fontWeight:800, color:c }}>{v}</div>
                    </div>
                  ))}
                </div>

                {d.amortization_type!=="revolving"&&(
                  <div style={{ fontSize:12, color:C.muted, marginBottom:12 }}>
                    {d.paid_installments}/{d.total_installments} parcelas pagas · {remaining} restantes
                  </div>
                )}

                {/* Ações */}
                <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                  <Btn onClick={()=>{ setPaying(isPayingThis?null:d.id); setPayAmt(""); }} style={{ flex:1, padding:"9px 0", fontSize:13 }}>
                    {isPayingThis?"Cancelar":"Pagar parcela"}
                  </Btn>
                  {d.amortization_type&&d.interest_rate&&(
                    <Btn variant="ghost" onClick={()=>setExpand(expand===d.id?null:d.id)} style={{ flex:1, padding:"9px 0", fontSize:13 }}>
                      {expand===d.id?"Fechar":"Ver projeção"}
                    </Btn>
                  )}
                  <button onClick={()=>askConfirm(`Excluir dívida "${d.name}"?`, ()=>debtHook.debts.remove(d.id), "Histórico de pagamentos também será removido.")} style={{ background:"none", border:`1.5px solid ${C.dLight}`, borderRadius:10, width:38, height:38, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>{UI.trash}</button>
                </div>

                {/* Formulário de pagamento inline */}
                {isPayingThis&&(
                  <div style={{ marginTop:14, background:C.sSoft, borderRadius:12, padding:"14px 16px" }}>
                    <div style={{ fontSize:13, fontWeight:700, marginBottom:10 }}>Pagamento deste mês</div>
                    {d.amortization_type&&d.interest_rate ? (
                      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:12 }}>
                        {[["Juros",fmt(next.interest)],["Amortização",fmt(next.principal)],["Total",fmt(next.total)]].map(([l,v])=>(
                          <div key={l} style={{ background:C.card, borderRadius:10, padding:"8px 10px", border:`1.5px solid ${C.border}` }}>
                            <div style={{ fontSize:9, color:C.muted, fontWeight:700, textTransform:"uppercase" }}>{l}</div>
                            <div style={{ fontSize:13, fontWeight:800 }}>{v}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ background:C.card, borderRadius:10, padding:"10px 14px", border:`1.5px solid ${C.border}`, marginBottom:12, display:"inline-block" }}>
                        <div style={{ fontSize:9, color:C.muted, fontWeight:700, textTransform:"uppercase" }}>Parcela mensal</div>
                        <div style={{ fontSize:16, fontWeight:900, color:C.primary }}>{fmt(next.total)}</div>
                      </div>
                    )}
                    <Field label="Valor personalizado (deixe vazio para usar o padrão)">
                      <CurrencyInput value={payAmt} onChange={setPayAmt} placeholder="Valor calculado automaticamente"/>
                    </Field>
                    <div style={{ marginTop:10 }}>
                      <Btn onClick={()=>confirmPayment(d.id)} style={{ width:"100%" }}>Confirmar Pagamento</Btn>
                    </div>
                  </div>
                )}

                {/* Tabela de amortização */}
                {expand===d.id&&table.length>0&&(
                  <div style={{ marginTop:14 }}>
                    <div style={{ fontSize:12, fontWeight:700, color:C.sub, textTransform:"uppercase", marginBottom:8 }}>Projeção de Amortização</div>
                    <div style={{ overflowX:"auto" }}>
                      <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
                        <thead>
                          <tr style={{ background:C.header, color:"#fff" }}>
                            {["Parcela","Pagamento","Juros","Amortização","Saldo"].map(h=>(
                              <th key={h} style={{ padding:"8px 10px", textAlign:"right", fontWeight:700, fontSize:12, whiteSpace:"nowrap" }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {displayTable.map((r,i)=>(
                            <tr key={i} style={{ background:i%2===0?C.soft:C.card, borderBottom:`1px solid ${C.border}` }}>
                              <td style={{ padding:"7px 10px", textAlign:"right", color:C.muted, fontWeight:600 }}>{r.n}</td>
                              <td style={{ padding:"7px 10px", textAlign:"right", fontWeight:700 }}>{fmt(r.payment)}</td>
                              <td style={{ padding:"7px 10px", textAlign:"right", color:C.danger }}>{fmt(r.interest)}</td>
                              <td style={{ padding:"7px 10px", textAlign:"right", color:C.success }}>{fmt(r.principal)}</td>
                              <td style={{ padding:"7px 10px", textAlign:"right", fontWeight:700 }}>{fmt(r.balance)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {table.length>6&&(
                      <button onClick={()=>setShowAll(p=>({...p,[d.id]:!p[d.id]}))} style={{ background:"none", border:"none", color:C.primary, fontSize:12, cursor:"pointer", marginTop:8, fontWeight:700 }}>
                        {showFull?"Mostrar menos":`Ver todas as ${table.length} parcelas`}
                      </button>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {activeDebts.length===0&&<Card><Empty msg="Nenhuma dívida ativa."/></Card>}

      {/* Dívidas quitadas */}
      {inactiveDebts.length>0&&(
        <Card>
          <STitle>Dívidas Quitadas ({inactiveDebts.length})</STitle>
          {inactiveDebts.map(d=>(
            <div key={d.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 0", borderBottom:`1px solid ${C.border}` }}>
              <Badge color={C.muted}>{DEBT_TYPES[d.debt_type]?.label||"Dívida"}</Badge>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700, fontSize:13 }}>{d.name}</div>
                <div style={{ fontSize:12, color:C.muted }}>{d.creditor}</div>
              </div>
              <Badge color={C.success}>Quitada</Badge>
            </div>
          ))}
        </Card>
      )}
      {confirmEl}
    </div>
  );
}

// ─── CONFIGURAÇÕES DA CASA ────────────────────────────────────────────────────
// Tema: "auto" (segue o sistema), "light" ou "dark". Guardado no aparelho.
function applyTheme(mode) {
  try {
    if (mode === "light" || mode === "dark") { document.documentElement.setAttribute("data-theme", mode); localStorage.setItem("fc_theme", mode); }
    else { document.documentElement.removeAttribute("data-theme"); localStorage.setItem("fc_theme", "auto"); }
  } catch(_) {}
}
function AppearanceCard() {
  const [mode, setMode] = useState("auto");
  useEffect(() => { try { setMode(localStorage.getItem("fc_theme") || "auto"); } catch(_) {} }, []);
  const pick = (m) => { setMode(m); applyTheme(m); };
  return (
    <Card>
      <STitle>Aparência</STitle>
      <div style={{ display:"flex", background:C.soft, borderRadius:12, padding:4, marginBottom:8 }}>
        {[["light","Claro"],["dark","Escuro"],["auto","Automático"]].map(([m,l])=>(
          <button key={m} onClick={()=>pick(m)} style={{
            flex:1, padding:"10px 8px", border:"none", borderRadius:9, fontSize:13, fontWeight:mode===m?800:500,
            cursor:"pointer", fontFamily:"inherit", background:mode===m?C.card:"transparent", color:mode===m?C.primary:C.muted,
          }}>{l}</button>
        ))}
      </div>
      <div style={{ fontSize:12, color:C.sub }}>Automático segue o tema do seu celular ou computador.</div>
    </Card>
  );
}

function ConfigTab({ household, members, supabase, householdId, onHouseholdChange }) {
  const [copied,      setCopied]   = useState(false);
  const [inviteEmail, setInvEmail] = useState("");
  const [sending,     setSending]  = useState(false);
  const [inviteSent,  setInvSent]  = useState(false);
  const [myName,      setMyName]   = useState("");
  const [userId,      setUserId]   = useState(null);
  const [editingName, setEditingName] = useState(false);
  const [newName,     setNewName]  = useState("");
  const [confirmEl, askConfirm] = useConfirm();
  const [savingName,  setSavingName] = useState(false);
  const [nameSaved,   setNameSaved]  = useState(false);

  useEffect(()=>{
    supabase.auth.getUser().then(({ data:{ user } })=>{
      if (!user) return;
      setUserId(user.id);
      const me = members?.find(m=>m.user_id===user.id);
      if (me) setMyName(me.display_name);
    });
  }, [members]);

  const saveMyName = async () => {
    if (!newName.trim() || !userId) return;
    setSavingName(true);
    const { error } = await supabase
      .from("household_members")
      .update({ display_name: newName.trim() })
      .eq("household_id", householdId)
      .eq("user_id", userId);
    if (!error) {
      setMyName(newName.trim());
      setEditingName(false);
      setNameSaved(true);
      setTimeout(() => onHouseholdChange?.(), 1500);
    }
    setSavingName(false);
  };

  const copy = () => { navigator.clipboard.writeText(household?.invite_code||""); setCopied(true); setTimeout(()=>setCopied(false),2000); };

  const regenerate = () => askConfirm(
    "Gerar novo código de convite?",
    async () => {
      const newCode = Math.random().toString(36).slice(2,10).toUpperCase();
      await supabase.from("households").update({ invite_code: newCode }).eq("id", householdId);
      await onHouseholdChange?.();
    },
    "O código atual será invalidado imediatamente."
  );

  const sendInviteEmail = async () => {
    if (!inviteEmail || !household?.invite_code) return;
    setSending(true);
    try {
      await fetch("/api/email/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email:         inviteEmail,
          inviterName:   myName || "Seu parceiro",
          inviteCode:    household.invite_code,
          householdName: household.name,
        }),
      });
      setInvSent(true); setInvEmail("");
      setTimeout(()=>setInvSent(false), 4000);
    } catch {}
    setSending(false);
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:18 }}>

      <AppearanceCard />

      {/* ── Meu Perfil ── */}
      <Card>
        <STitle>Meu Perfil</STitle>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:12 }}>
          <div>
            <div style={{ fontSize:12, color:C.sub, marginBottom:2 }}>Seu nome no app</div>
            {!editingName ? (
              <div style={{ fontWeight:800, fontSize:18, color:C.text }}>{myName || "—"}</div>
            ) : (
              <input
                autoFocus
                value={newName}
                onChange={e=>setNewName(e.target.value)}
                onKeyDown={e=>{ if(e.key==="Enter") saveMyName(); if(e.key==="Escape") setEditingName(false); }}
                placeholder="Seu nome..."
                style={{ border:`1.5px solid ${C.primary}`, borderRadius:10, padding:"8px 12px", fontSize:16, fontWeight:700, outline:"none", fontFamily:"inherit", color:C.text, width:180 }}
              />
            )}
          </div>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            {!editingName ? (
              <button onClick={()=>{ setNewName(myName); setEditingName(true); }} style={{ background:C.pLight, border:"none", borderRadius:10, padding:"8px 14px", fontSize:13, fontWeight:700, color:C.primary, cursor:"pointer", fontFamily:"inherit", display:"flex", alignItems:"center", gap:6 }}>
                {UI.edit} Editar
              </button>
            ) : (
              <>
                <button onClick={()=>setEditingName(false)} style={{ background:C.soft, border:"none", borderRadius:10, padding:"8px 12px", fontSize:13, fontWeight:600, color:C.muted, cursor:"pointer", fontFamily:"inherit" }}>
                  Cancelar
                </button>
                <button onClick={saveMyName} disabled={savingName||!newName.trim()} style={{ background:C.primary, border:"none", borderRadius:10, padding:"8px 14px", fontSize:13, fontWeight:700, color:C.onPrimary, cursor:"pointer", fontFamily:"inherit", opacity:savingName||!newName.trim()?0.6:1 }}>
                  {savingName?"Salvando…":"Salvar"}
                </button>
              </>
            )}
          </div>
        </div>
        {nameSaved && <div style={{ marginTop:10, color:C.success, fontSize:13, fontWeight:600 }}>Nome atualizado com sucesso!</div>}
      </Card>

      <Card>
        <STitle>Sua Casa</STitle>
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          <div style={{ fontSize:13, color:C.sub }}>Nome</div>
          <div style={{ fontWeight:800, fontSize:18, color:C.text }}>{household?.name}</div>
        </div>
        <hr style={{ border:"none", borderTop:`1px solid ${C.border}`, margin:"16px 0" }}/>

        {/* Modo de divisão */}
        <div style={{ marginBottom:16 }}>
          <div style={{ fontSize:13, fontWeight:700, color:C.text, marginBottom:8 }}>Modo de divisão</div>
          <div style={{ display:"flex", background:C.soft, borderRadius:12, padding:4, marginBottom:8 }}>
            {[["split","Split Individual","Despesas divididas entre membros"],["joint","Modo Conjunto","Casa como unidade financeira única"]].map(([m,l,desc])=>(
              <button key={m} onClick={async()=>{ if (household?.mode===m) return; const { error } = await supabase.from("households").update({mode:m}).eq("id",householdId); if (!error) await onHouseholdChange?.(); }} style={{
                flex:1, padding:"10px 8px", border:"none", borderRadius:9, fontSize:12, fontWeight:household?.mode===m?800:500,
                cursor:"pointer", fontFamily:"inherit", textAlign:"center",
                background:household?.mode===m?C.card:"transparent",
                color:household?.mode===m?C.primary:C.muted,
                boxShadow:household?.mode===m?"0 1px 4px rgba(0,0,0,.08)":"none",
              }}>{l}</button>
            ))}
          </div>
          <div style={{ fontSize:12, color:C.muted, lineHeight:1.6 }}>
            {household?.mode==="joint"
              ? "Modo Conjunto ativo — receitas e despesas são da casa como um todo, sem divisão individual."
              : "Split Individual ativo — cada membro tem sua parte calculada separadamente."}
          </div>
        </div>
        <hr style={{ border:"none", borderTop:`1px solid ${C.border}`, margin:"0 0 16px" }}/>

        <div style={{ fontSize:13, color:C.sub, marginBottom:8 }}>Membros ({members.length}/2)</div>
        {members.map(m=>(<br/>)).slice(0,0)}{members.map(m=>(
          <div key={m.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 13px", background:C.soft, borderRadius:10, marginBottom:8 }}>
            <div style={{ width:36, height:36, borderRadius:"50%", background:C.primary, display:"flex", alignItems:"center", justifyContent:"center", color:C.onPrimary, fontWeight:800, fontSize:16 }}>{m.display_name[0].toUpperCase()}</div>
            <div>
              <div style={{ fontWeight:700 }}>{m.display_name}</div>
              <div style={{ fontSize:12, color:C.muted }}>{m.role==="owner"?"Criador da casa":"Membro"}</div>
            </div>
          </div>
        ))}
      </Card>

      {members.length < 2 && household && (
        <Card style={{ border:`2px dashed ${C.primary}` }}>
          <STitle>Código de Convite</STitle>
          <p style={{ margin:"0 0 14px", fontSize:13, color:C.sub }}>Compartilhe este código com seu parceiro para que ele entre na sua casa:</p>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ flex:1, background:C.pLight, borderRadius:12, padding:"14px 18px", fontFamily:"monospace", fontSize:24, fontWeight:900, color:C.primary, letterSpacing:".15em", textAlign:"center" }}>{household.invite_code}</div>
            <Btn onClick={copy} style={{ padding:"14px 18px" }}>{copied?"Copiado!":"Copiar código"}</Btn>
          </div>

          {/* Enviar convite por email */}
          <div style={{ marginTop:16, padding:"14px 16px", background:C.soft, borderRadius:14, border:`1.5px solid ${C.border}` }}>
            <div style={{ fontSize:13, fontWeight:700, color:C.text, marginBottom:10 }}>Enviar convite por email</div>
            <div style={{ display:"flex", gap:8 }}>
              <input
                type="email"
                placeholder="email@parceiro.com"
                value={inviteEmail}
                onChange={e=>setInvEmail(e.target.value)}
                style={{ flex:1, border:`1.5px solid ${C.border}`, borderRadius:10, padding:"10px 14px", fontSize:14, outline:"none", fontFamily:"inherit", color:C.text, background:C.input }}
              />
              <Btn onClick={sendInviteEmail} disabled={sending||!inviteEmail} style={{ padding:"10px 16px", fontSize:13 }}>
                {sending?"Enviando…":"Enviar"}
              </Btn>
            </div>
            {inviteSent&&<div style={{ marginTop:8, color:C.success, fontSize:13, fontWeight:600 }}>Convite enviado com sucesso!</div>}
          </div>

          <button onClick={regenerate} style={{ background:"none", border:"none", color:C.muted, fontSize:12, cursor:"pointer", marginTop:10, textDecoration:"underline" }}>Gerar novo código</button>
        </Card>
      )}
      {confirmEl}
    </div>
  );
}
