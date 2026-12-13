"use client";
import { CATS, CAT_LABEL, ROLE_WEIGHTS, type Cat, type Weights } from "@/lib/valuation";
import { SlidersIcon, cardCls } from "./ui";

const SHORT_LABEL: Record<Cat, string> = {
  batting: "Batting Impact",
  bowling: "Bowling Impact",
  consistency: "Consistency",
  scarcity: "Role Scarcity",
  market: "Market & Trend",
};

const PRESETS: { id: string; label: string; weights: Weights | null }[] = [
  { id: "role", label: "Role-Aware", weights: null },
  {
    id: "bat",
    label: "Power Batting",
    weights: { batting: 0.45, bowling: 0.1, consistency: 0.2, scarcity: 0.1, market: 0.15 },
  },
  {
    id: "bowl",
    label: "Bowling Attack",
    weights: { batting: 0.1, bowling: 0.45, consistency: 0.2, scarcity: 0.15, market: 0.1 },
  },
  {
    id: "moneyball",
    label: "Moneyball & Trend",
    weights: { batting: 0.2, bowling: 0.2, consistency: 0.15, scarcity: 0.15, market: 0.3 },
  },
];

function weightsMatch(a: Weights | null, b: Weights | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return CATS.every((c) => Math.round(a[c] * 100) === Math.round(b[c] * 100));
}

export function WeightSliders({
  weights,
  onChange,
}: {
  weights: Weights;
  onChange: (w: Weights) => void;
}) {
  const sum = CATS.reduce((acc, c) => acc + Math.round(weights[c] * 100), 0);

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {CATS.map((c) => {
        const raw = Math.round(weights[c] * 100);
        const share = sum > 0 ? Math.round((raw / sum) * 100) : 0;
        return (
          <div
            key={c}
            className="flex flex-col justify-between rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2.5"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor={`slider-${c}`}
                title={CAT_LABEL[c]}
                className="truncate text-xs font-medium text-zinc-300"
              >
                {SHORT_LABEL[c]}
              </label>
              <span className="shrink-0 rounded bg-zinc-800/90 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-300">
                {raw}{" "}
                <span className="text-[10px] font-normal text-zinc-400">
                  ({share}%)
                </span>
              </span>
            </div>
            <input
              id={`slider-${c}`}
              type="range"
              min={0}
              max={100}
              value={raw}
              aria-label={CAT_LABEL[c]}
              onChange={(e) =>
                onChange({ ...weights, [c]: Number(e.target.value) / 100 })
              }
              className="ipl-slider w-full"
            />
          </div>
        );
      })}
    </div>
  );
}

export function WeightStudio({
  gw,
  setGw,
}: {
  gw: Weights | null;
  setGw: (w: Weights | null) => void;
}) {
  const activePreset =
    PRESETS.find((p) => weightsMatch(gw, p.weights))?.id ?? "custom";

  return (
    <section className={`${cardCls} p-4 sm:p-5`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
            <SlidersIcon className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Live Valuation Weights
            </h2>
            <p className="text-xs text-zinc-400">
              {gw
                ? "Custom override active — applied across all players (missing skills excluded)."
                : "Role-aware defaults active — Batters, Bowlers, Keepers & All-Rounders use tailored weights."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((preset) => {
            const active = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  setGw(preset.weights ? { ...preset.weights } : null)
                }
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${
                  active
                    ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                    : "bg-zinc-950/70 text-zinc-400 ring-1 ring-zinc-800 hover:bg-zinc-800/80 hover:text-zinc-200"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          {activePreset === "custom" && (
            <button
              type="button"
              onClick={() => setGw(null)}
              className="cursor-pointer rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-xs font-medium text-amber-300 ring-1 ring-amber-500/35 transition hover:bg-amber-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <WeightSliders
        weights={gw ?? ROLE_WEIGHTS["All-Rounder"]}
        onChange={setGw}
      />
    </section>
  );
}
