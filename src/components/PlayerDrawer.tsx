"use client";
import { useEffect, useState } from "react";
import {
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Player } from "@/data/players";
import {
  CATS,
  CAT_LABEL,
  ROLE_WEIGHTS,
  evaluate,
  type Weights,
} from "@/lib/valuation";
import {
  CloseIcon,
  TeamBadge,
  VerdictBadge,
  barColor,
  cardCls,
  cr,
  pc,
  playerEvidence,
  sg,
  tc,
} from "./ui";
import { WeightSliders } from "./WeightStudio";

export function PlayerDrawer({
  p,
  gw,
  shortlisted,
  onToggleShortlist,
  onClose,
}: {
  p: Player;
  gw: Weights | null;
  shortlisted: boolean;
  onToggleShortlist: (id: string) => void;
  onClose: () => void;
}) {
  const [lw, setLw] = useState<Weights>(gw ?? ROLE_WEIGHTS[p.role]);
  const v = evaluate(p, lw);
  const ev = playerEvidence(p);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const radar = CATS.map((c) => ({
    c: CAT_LABEL[c].split(" ")[0],
    s: Math.round(v.scores[c] ?? 0),
  }));
  const trend = ["2024", "2025", "2026"].map((s, i) => ({
    s,
    impact: p.trend[i],
  }));

  const deltaTone =
    v.delta == null
      ? "text-zinc-300"
      : v.delta >= 0
        ? "text-emerald-400"
        : "text-rose-400";

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/70 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${p.name} scouting profile`}
    >
      <aside
        className="h-full w-full max-w-2xl space-y-4 overflow-y-auto border-l border-zinc-800 bg-[#090d16] p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-white">
                {p.name}
              </h2>
              <TeamBadge team={p.team} />
              <VerdictBadge v={v.verdict} />
            </div>
            <p className="mt-1 text-sm text-zinc-400">
              {p.role} · {p.tag} · {p.overseas ? "Overseas" : "Indian"} · Age{" "}
              {p.age} · Base {cr(p.base)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleShortlist(p.id)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${
                shortlisted
                  ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40 hover:bg-emerald-500/30"
                  : "bg-zinc-900 text-zinc-200 ring-1 ring-zinc-700 hover:bg-zinc-800"
              }`}
            >
              {shortlisted ? "✓ Shortlisted" : "+ Add to Compare"}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close player drawer"
              className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className={`${cardCls} p-4`}>
            <div className="text-xs font-medium text-zinc-400">Fair worth</div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-300">
              {cr(v.worth)}
            </div>
            <div className="mt-0.5 text-xs tabular-nums text-zinc-400">
              Band: ₹{v.min.toFixed(1)}–{v.max.toFixed(1)} Cr
            </div>
          </div>
          <div className={`${cardCls} p-4`}>
            <div className="text-xs font-medium text-zinc-400">
              Auction price
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-white">
              {cr(v.price)}
            </div>
            <div className="mt-0.5 text-xs text-zinc-400">
              {p.price == null
                ? "Unpriced / unsold"
                : v.efficiency != null
                  ? `${v.efficiency.toFixed(2)}× value return`
                  : "Auction contract"}
            </div>
          </div>
          <div className={`${cardCls} p-4`}>
            <div className="text-xs font-medium text-zinc-400">
              Value delta
            </div>
            <div className={`mt-1 text-2xl font-bold tabular-nums ${deltaTone}`}>
              {sg(v.delta)}
            </div>
            <div className="mt-0.5 text-xs tabular-nums text-zinc-400">
              {pc(v.deltaPct)} vs price paid
            </div>
          </div>
        </div>

        <div className={`${cardCls} px-4 py-3`}>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-300">
              Composite score &amp; sample confidence
            </span>
            <span className="tabular-nums text-zinc-400">
              Composite{" "}
              <b className={tc(v.composite)}>{v.composite.toFixed(0)}/100</b> ·
              Confidence <b>{Math.round(v.confidence * 100)}%</b>
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all"
              style={{ width: `${Math.round(v.confidence * 100)}%` }}
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className={`${cardCls} p-4`}>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Skill Radar
            </div>
            <div className="h-52 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <RadarChart data={radar}>
                  <PolarGrid stroke="#27272a" />
                  <PolarAngleAxis
                    dataKey="c"
                    tick={{ fill: "#a1a1aa", fontSize: 11 }}
                  />
                  <Radar
                    dataKey="s"
                    stroke="#34d399"
                    fill="#34d399"
                    fillOpacity={0.28}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`${cardCls} p-4`}>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              3-Year Impact Trend (2024–2026)
            </div>
            <div className="h-52 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart
                  data={trend}
                  margin={{ top: 10, right: 12, bottom: 4, left: -16 }}
                >
                  <XAxis dataKey="s" stroke="#71717a" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#71717a" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      background: "#09090b",
                      border: "1px solid #3f3f46",
                      borderRadius: "10px",
                      fontSize: "12px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="impact"
                    stroke="#fbbf24"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#fbbf24" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {CATS.map((c) => {
            const score = v.scores[c];
            return (
              <div key={c} className={`${cardCls} p-3.5`}>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-zinc-200">
                    {CAT_LABEL[c]}
                  </span>
                  <span className={`font-semibold tabular-nums ${tc(score)}`}>
                    {score == null ? "N/A" : score.toFixed(0)} · {v.tiers[c]}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className={`h-full rounded-full transition-all ${barColor(score)}`}
                    style={{ width: `${score ?? 0}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-zinc-400">{ev[c]}</p>
              </div>
            );
          })}
        </div>

        <div className={`${cardCls} p-4`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                What-If Weight Simulator
              </h3>
              <p className="text-xs text-zinc-400">
                Test how {p.name}&apos;s fair worth shifts under different
                auction priorities.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLw(ROLE_WEIGHTS[p.role])}
              className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-emerald-300 transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
            >
              Reset to {p.role} default
            </button>
          </div>
          <WeightSliders weights={lw} onChange={setLw} />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-sm">
            <span className="text-zinc-300">Simulated fair worth</span>
            <span className="font-semibold tabular-nums text-white">
              {cr(v.worth)}{" "}
              <span className={`ml-1 ${deltaTone}`}>
                ({sg(v.delta)} vs price)
              </span>
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
