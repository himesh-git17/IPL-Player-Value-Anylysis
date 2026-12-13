"use client";
import { useEffect } from "react";
import { SHRINK_K, TIERS, VERDICT_BAND, WORTH } from "@/lib/valuation";
import { CloseIcon } from "./ui";

const STEPS = [
  {
    num: "01",
    title: "Normalise Stats (0–100)",
    body: "Each metric is scaled cleanly with scale(x, lo, hi) (clamped 0–100, reversed for economy). Batting weights runs 30%, SR 25%, avg 20%, boundary% 15%, phase SR 10%. Bowling weights wickets 30%, economy 25%, dot% 20%, death economy 25%. Consistency combines CV 40%, chase/KO 35%, POM 25%. Scarcity blends role demand 50%, Indian slot value 20%, availability 30%. Market reflects age curve (peak 27.5) 35%, 20/30/50 trend 45%, base price 20%. Actual price is never an input.",
  },
  {
    num: "02",
    title: "Small-Sample Shrinkage",
    body: `Empirical-Bayes pull toward neutral 50 via w·raw + (1−w)·50 where w = n/(n+k), with k = ${SHRINK_K.bat} balls faced, ${SHRINK_K.bowl} balls bowled, and ${SHRINK_K.mat} matches. Zero-sample categories stay N/A instead of penalizing specialists.`,
  },
  {
    num: "03",
    title: "Performance Tiers & Role Composite",
    body: `Scores ≥ ${TIERS.elite} are Elite / High Value, ≥ ${TIERS.solid} are Solid / Fair, and below ${TIERS.solid} are Below Par. Role weights (or your custom sliders) are renormalised over applicable categories only—so a pure batter's N/A bowling is excluded rather than scored 0.`,
  },
  {
    num: "04",
    title: "Fair Worth Curve & Uncertainty Band",
    body: `Fair worth (₹ Cr) = ${WORTH.floor} + (composite / 100)^${WORTH.power} × ${WORTH.ceil}. Confidence scales with balls faced + bowled (up to 300), setting the range band at worth ± (12% + 18% × (1 − confidence)).`,
  },
  {
    num: "05",
    title: "Auction Verdicts",
    body: `Δ = worth − price and Δ% = Δ / price. ≥ +${VERDICT_BAND * 100}% is Steal / Undervalued, ≤ −${VERDICT_BAND * 100}% is Overpaid / Hype Tax, and in-between is Fairly Priced. Players age ≤ 24 with +10 impact trend and positive Δ earn Breakout Candidate. Missing price yields Unpriced.`,
  },
];

export function MethodModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="How worth is calculated"
    >
      <div
        className="max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-800 bg-[#090d16] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">
              How Fair Worth Is Calculated
            </h2>
            <p className="text-xs text-zinc-400">
              Transparent, non-circular valuation engine defined in{" "}
              <code className="rounded bg-zinc-900 px-1.5 py-0.5 text-emerald-300">
                src/lib/valuation.ts
              </code>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close methodology modal"
            className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          {STEPS.map((st) => (
            <div
              key={st.num}
              className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3.5"
            >
              <div className="flex items-center gap-2.5">
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-bold tabular-nums text-emerald-300">
                  {st.num}
                </span>
                <h3 className="text-sm font-semibold text-zinc-100">
                  {st.title}
                </h3>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                {st.body}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-zinc-800 pt-4">
          <span className="text-xs text-zinc-500">
            Seed dataset is illustrative; upload CSV/JSON for live squad data.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
