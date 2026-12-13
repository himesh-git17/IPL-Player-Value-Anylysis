"use client";
import type { Player } from "@/data/players";
import { TIERS, type Cat, type Valuation } from "@/lib/valuation";

export type Row = { p: Player; v: Valuation };

export const cr = (n: number | null) => (n == null ? "—" : `₹${n.toFixed(1)} Cr`);
export const sg = (n: number | null) =>
  n == null ? "—" : `${n >= 0 ? "+" : "−"}₹${Math.abs(n).toFixed(1)} Cr`;
export const pc = (n: number | null) =>
  n == null ? "—" : `${n >= 0 ? "+" : "−"}${Math.abs(n * 100).toFixed(0)}%`;

export const tc = (s: number | null) =>
  s == null
    ? "text-zinc-500"
    : s >= TIERS.elite
      ? "text-emerald-400"
      : s >= TIERS.solid
        ? "text-sky-400"
        : "text-rose-400";

export const barColor = (s: number | null) =>
  s == null
    ? "bg-zinc-700"
    : s >= TIERS.elite
      ? "bg-emerald-500"
      : s >= TIERS.solid
        ? "bg-sky-500"
        : "bg-rose-500";

export const VERDICT_STYLE: Record<
  string,
  { pill: string; dot: string; hex: string }
> = {
  "Steal / Undervalued": {
    pill: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/35",
    dot: "bg-emerald-400",
    hex: "#34d399",
  },
  "Fairly Priced": {
    pill: "bg-sky-500/15 text-sky-300 ring-sky-500/35",
    dot: "bg-sky-400",
    hex: "#38bdf8",
  },
  "Overpaid / Hype Tax": {
    pill: "bg-rose-500/15 text-rose-300 ring-rose-500/35",
    dot: "bg-rose-400",
    hex: "#fb7185",
  },
  "Breakout Candidate": {
    pill: "bg-amber-500/15 text-amber-300 ring-amber-500/35",
    dot: "bg-amber-400",
    hex: "#fbbf24",
  },
  Unpriced: {
    pill: "bg-zinc-500/15 text-zinc-300 ring-zinc-500/35",
    dot: "bg-zinc-400",
    hex: "#a1a1aa",
  },
};

export const TEAM_COLOR: Record<string, string> = {
  MI: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  CSK: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  RCB: "bg-red-500/15 text-red-300 border-red-500/30",
  KKR: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  SRH: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  GT: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  LSG: "bg-teal-500/15 text-teal-300 border-teal-500/30",
  PBKS: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  RR: "bg-pink-500/15 text-pink-300 border-pink-500/30",
  DC: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
};

export const cardCls =
  "rounded-2xl border border-zinc-800/90 bg-zinc-900/60 backdrop-blur-sm shadow-lg shadow-black/20";

export const inputCls =
  "rounded-lg border border-zinc-800 bg-zinc-950/90 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20";

export const selectCls =
  "rounded-lg border border-zinc-800 bg-zinc-950/90 px-3 py-2 text-sm text-zinc-200 transition hover:border-zinc-700 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer";

export function TeamBadge({ team }: { team: string }) {
  const cls =
    TEAM_COLOR[team] ?? "bg-zinc-800/80 text-zinc-300 border-zinc-700/70";
  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-semibold tracking-wide ${cls}`}
    >
      {team}
    </span>
  );
}

export function VerdictBadge({ v }: { v: string }) {
  const s = VERDICT_STYLE[v] ?? VERDICT_STYLE.Unpriced;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${s.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {v}
    </span>
  );
}

export function playerEvidence(p: Player): Record<Cat, string> {
  return {
    batting: p.bat.balls
      ? `${p.bat.runs} runs · SR ${p.bat.sr} · Avg ${p.bat.avg} · Boundary ${p.bat.bd}% · PP/Mid/Death SR ${p.bat.ph.join("/")} (${p.bat.balls} balls)`
      : "No meaningful batting sample (excluded from composite)",
    bowling: p.bowl.balls
      ? `${p.bowl.wk} wkts · Eco ${p.bowl.eco} · Dot ${p.bowl.dot}% · Death eco ${p.bowl.de} (${p.bowl.balls} balls)`
      : "Did not bowl (excluded from composite)",
    consistency: `Consistency ${p.cl.cv}/100 · Chase/KO impact ${p.cl.ch}/100 · ${p.cl.pom} POM in ${p.cl.mat} matches`,
    scarcity: `${p.tag} · ${p.overseas ? "Overseas (slot-capped)" : "Indian core"} · Available ${p.avail}/14 matches`,
    market: `Age ${p.age} · Base ${cr(p.base)} · Impact trend ${p.trend.join(" → ")}`,
  };
}

export function SearchIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

export function UploadIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" x2="12" y1="3" y2="15" />
    </svg>
  );
}

export function DownloadIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
    </svg>
  );
}

export function CloseIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

export function InfoIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

export function SlidersIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" x2="4" y1="21" y2="14" />
      <line x1="4" x2="4" y1="10" y2="3" />
      <line x1="12" x2="12" y1="21" y2="12" />
      <line x1="12" x2="12" y1="8" y2="3" />
      <line x1="20" x2="20" y1="21" y2="16" />
      <line x1="20" x2="20" y1="12" y2="3" />
      <line x1="2" x2="6" y1="14" y2="14" />
      <line x1="10" x2="14" y1="8" y2="8" />
      <line x1="18" x2="22" y1="16" y2="16" />
    </svg>
  );
}

export function SparklesIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
    </svg>
  );
}
