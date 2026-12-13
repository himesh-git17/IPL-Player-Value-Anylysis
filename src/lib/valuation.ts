/** VALUATION LAYER: pure functions, no UI or data imports beyond types. Never returns NaN/Infinity. */
import type { Player, Role, Tag } from "@/data/players";

export const CATS = ["batting", "bowling", "consistency", "scarcity", "market"] as const;
export type Cat = (typeof CATS)[number];
export type Weights = Record<Cat, number>;
export const CAT_LABEL: Record<Cat, string> = {
  batting: "Batting Impact", bowling: "Bowling Impact", consistency: "Consistency & Clutch",
  scarcity: "Role Scarcity & Availability", market: "Market & Career Curve",
};
export const ROLE_WEIGHTS: Record<Role, Weights> = {
  Batter: { batting: 0.4, bowling: 0, consistency: 0.25, scarcity: 0.15, market: 0.2 },
  Bowler: { batting: 0, bowling: 0.4, consistency: 0.2, scarcity: 0.2, market: 0.2 },
  "All-Rounder": { batting: 0.25, bowling: 0.25, consistency: 0.15, scarcity: 0.2, market: 0.15 },
  Wicketkeeper: { batting: 0.35, bowling: 0, consistency: 0.2, scarcity: 0.25, market: 0.2 },
};
export const TIERS = { elite: 75, solid: 55 };         // score >= elite -> Elite; >= solid -> Solid; else Below Par
export const VERDICT_BAND = 0.25;                       // ±25% price delta
export const WORTH = { floor: 0.3, ceil: 24, power: 2.6 }; // worth = floor + (score/100)^power * ceil  (₹ Cr)
export const SHRINK_K = { bat: 150, bowl: 120, mat: 6 };   // pseudo-sample sizes pulling small samples toward 50
export const DEMAND: Record<Tag, number> = {
  "Pace AR": 85, "Spin AR": 80, Finisher: 85, "Death Bowler": 85, "PP Bowler": 78, Keeper: 72, Spinner: 60, Pacer: 58, "Top Order": 45,
};

export type Tier = "Elite / High Value" | "Solid / Fair" | "Below Par / Overvalued" | "N/A";
export type Verdict = "Steal / Undervalued" | "Fairly Priced" | "Overpaid / Hype Tax" | "Breakout Candidate" | "Unpriced";
export interface Valuation {
  scores: Record<Cat, number | null>; tiers: Record<Cat, Tier>; composite: number;
  worth: number; min: number; max: number; confidence: number;
  price: number | null; delta: number | null; deltaPct: number | null; efficiency: number | null; verdict: Verdict;
}

const fin = (x: unknown, d = 0) => (typeof x === "number" && Number.isFinite(x) ? x : d);
/** Linear 0-100 normalisation; pass hi < lo for "lower is better" stats (e.g. economy). */
export const scale = (x: number, lo: number, hi: number) => {
  const v = fin(x, NaN);
  if (!Number.isFinite(v) || hi === lo) return 0;
  return Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100));
};
/** Empirical-Bayes style shrinkage toward 50 for small samples. */
export const shrink = (s: number, n: number, k: number) => {
  const w = fin(n) > 0 ? n / (n + k) : 0;
  return w * s + (1 - w) * 50;
};
export const tierOf = (s: number | null): Tier =>
  s == null || !Number.isFinite(s) ? "N/A" : s >= TIERS.elite ? "Elite / High Value" : s >= TIERS.solid ? "Solid / Fair" : "Below Par / Overvalued";

export function categoryScores(p: Player): Record<Cat, number | null> {
  const b = p.bat, w = p.bowl, c = p.cl;
  const phase = (fin(b.ph?.[0]) + fin(b.ph?.[1]) + fin(b.ph?.[2])) / 3;
  const batting = fin(b.balls) > 0
    ? shrink(0.3 * scale(b.runs, 0, 650) + 0.25 * scale(b.sr, 110, 180) + 0.2 * scale(b.avg, 10, 50) + 0.15 * scale(b.bd, 10, 25) + 0.1 * scale(phase, 110, 190), b.balls, SHRINK_K.bat)
    : null;
  const bowling = fin(w.balls) > 0
    ? shrink(0.3 * scale(w.wk, 0, 25) + 0.25 * scale(w.eco, 11, 7) + 0.2 * scale(w.dot, 28, 46) + 0.25 * scale(w.de, 12, 8.5), w.balls, SHRINK_K.bowl)
    : null;
  const consistency = shrink(0.4 * scale(c.cv, 0, 100) + 0.35 * scale(c.ch, 0, 100) + 0.25 * scale(c.pom, 0, 4), c.mat, SHRINK_K.mat);
  const scarcity = 0.5 * (DEMAND[p.tag] ?? 50) + 0.2 * (p.overseas ? 40 : 100) + 0.3 * scale(p.avail, 0, 14);
  const [t0, t1, t2] = (p.trend ?? [50, 50, 50]).map((x) => fin(x, 50));
  // Price is deliberately NOT an input here, otherwise worth-vs-price would be circular.
  const market = 0.35 * Math.max(0, 100 - Math.abs(fin(p.age, 27.5) - 27.5) * 6) + 0.45 * (0.2 * t0 + 0.3 * t1 + 0.5 * t2) + 0.2 * scale(p.base, 0.2, 2);
  return { batting, bowling, consistency, scarcity, market };
}

export function evaluate(p: Player, custom?: Weights | null): Valuation {
  const scores = categoryScores(p);
  // Weighted mean over applicable categories only (null score or 0 weight is dropped and weights renormalised).
  const blend = (w: Weights) => {
    let s = 0, t = 0;
    for (const k of CATS) { const sc = scores[k], wt = Math.max(0, fin(w[k])); if (sc != null && wt > 0) { s += sc * wt; t += wt; } }
    return t > 0 ? s / t : null;
  };
  const composite = blend(custom ?? ROLE_WEIGHTS[p.role]) ?? blend(ROLE_WEIGHTS[p.role]) ?? 50;
  const worth = WORTH.floor + Math.pow(composite / 100, WORTH.power) * WORTH.ceil;
  const confidence = Math.min(1, (fin(p.bat?.balls) + fin(p.bowl?.balls)) / 300);
  const half = worth * (0.12 + 0.18 * (1 - confidence));
  const price = typeof p.price === "number" && Number.isFinite(p.price) && p.price > 0 ? p.price : null;
  const delta = price == null ? null : worth - price;
  const deltaPct = price == null || delta == null ? null : delta / price;
  let verdict: Verdict = "Unpriced";
  if (deltaPct != null) {
    const rising = fin(p.trend?.[2]) - fin(p.trend?.[0]) >= 10;
    verdict = p.age <= 24 && rising && deltaPct > 0 ? "Breakout Candidate"
      : deltaPct >= VERDICT_BAND ? "Steal / Undervalued" : deltaPct <= -VERDICT_BAND ? "Overpaid / Hype Tax" : "Fairly Priced";
  }
  const tiers = Object.fromEntries(CATS.map((k) => [k, tierOf(scores[k])])) as Record<Cat, Tier>;
  return { scores, tiers, composite, worth, min: Math.max(0, worth - half), max: worth + half, confidence, price, delta, deltaPct, efficiency: price == null ? null : worth / price, verdict };
}
