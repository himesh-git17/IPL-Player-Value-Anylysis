import { describe, expect, it } from "vitest";
import { PLAYERS, type Player } from "@/data/players";
import { CATS, ROLE_WEIGHTS, evaluate, scale, shrink, tierOf } from "./valuation";

const base = PLAYERS.find((p) => p.id === "p1")!;
const mk = (o: Partial<Player> = {}): Player => ({ ...base, ...o });
const allFinite = (v: ReturnType<typeof evaluate>) =>
  [v.composite, v.worth, v.min, v.max, v.confidence, ...CATS.map((c) => v.scores[c] ?? 0)].every(Number.isFinite);

describe("tierOf", () => {
  it("applies thresholds at the boundaries", () => {
    expect(tierOf(75)).toBe("Elite / High Value");
    expect(tierOf(74.9)).toBe("Solid / Fair");
    expect(tierOf(55)).toBe("Solid / Fair");
    expect(tierOf(54.9)).toBe("Below Par / Overvalued");
    expect(tierOf(null)).toBe("N/A");
    expect(tierOf(NaN)).toBe("N/A");
  });
});

describe("helpers", () => {
  it("scale clamps, inverts and survives bad input", () => {
    expect(scale(500, 0, 100)).toBe(100);
    expect(scale(7, 11, 7)).toBe(100); // lower-is-better
    expect(scale(NaN, 0, 10)).toBe(0);
    expect(scale(5, 3, 3)).toBe(0);
  });
  it("shrink returns the prior with zero sample", () => {
    expect(shrink(100, 0, 50)).toBe(50);
    expect(shrink(100, 1e9, 50)).toBeCloseTo(100, 3);
  });
});

describe("evaluate", () => {
  it("pure batter: bowling score is null (zero balls bowled), no NaN", () => {
    const v = evaluate(base);
    expect(v.scores.bowling).toBeNull();
    expect(v.tiers.bowling).toBe("N/A");
    expect(allFinite(v)).toBe(true);
  });
  it("low sample size is shrunk toward 50", () => {
    const tiny = evaluate(mk({ bat: { ...base.bat, balls: 5 } }));
    expect(tiny.scores.batting!).toBeLessThan(55);
    expect(evaluate(base).scores.batting!).toBeGreaterThan(60);
    expect(tiny.confidence).toBeLessThan(evaluate(base).confidence);
  });
  it("missing / zero / NaN price gives Unpriced with null deltas", () => {
    for (const price of [null, 0, NaN]) {
      const v = evaluate(mk({ price }));
      expect(v.verdict).toBe("Unpriced");
      expect(v.delta).toBeNull();
      expect(v.deltaPct).toBeNull();
      expect(v.efficiency).toBeNull();
      expect(allFinite(v)).toBe(true);
    }
  });
  it("completely empty player stays finite", () => {
    const empty = mk({ bat: { runs: 0, sr: 0, avg: 0, bd: 0, balls: 0, ph: [0, 0, 0] }, bowl: { wk: 0, eco: 0, dot: 0, de: 0, balls: 0 }, cl: { cv: 0, ch: 0, pom: 0, mat: 0 }, avail: 0, age: NaN, base: NaN });
    expect(allFinite(evaluate(empty))).toBe(true);
  });
  it("all-zero custom weights fall back to role weights", () => {
    const zero = { batting: 0, bowling: 0, consistency: 0, scarcity: 0, market: 0 };
    expect(evaluate(base, zero).worth).toBeCloseTo(evaluate(base, ROLE_WEIGHTS.Batter).worth, 6);
  });
  it("custom weights move fair worth; bowling weight on a pure batter is ignored", () => {
    const bat = { batting: 1, bowling: 0, consistency: 0, scarcity: 0, market: 0 };
    const mkt = { batting: 0, bowling: 0, consistency: 0, scarcity: 0, market: 1 };
    expect(evaluate(base, bat).worth).not.toBeCloseTo(evaluate(base, mkt).worth, 2);
    expect(evaluate(base, { ...bat, bowling: 5 }).worth).toBeCloseTo(evaluate(base, bat).worth, 6);
  });
  it("verdicts: steal, overpaid, fair, breakout", () => {
    const w = evaluate(base).worth;
    expect(evaluate(mk({ price: w / 2 })).verdict).toBe("Steal / Undervalued");
    expect(evaluate(mk({ price: w * 2 })).verdict).toBe("Overpaid / Hype Tax");
    expect(evaluate(mk({ price: w })).verdict).toBe("Fairly Priced");
    expect(evaluate(mk({ age: 21, trend: [30, 45, 70], price: w / 2 })).verdict).toBe("Breakout Candidate");
  });
  it("fair-value range brackets worth and delta math is consistent", () => {
    const v = evaluate(mk({ price: 10 }));
    expect(v.min).toBeLessThanOrEqual(v.worth);
    expect(v.max).toBeGreaterThanOrEqual(v.worth);
    expect(v.delta).toBeCloseTo(v.worth - 10, 6);
    expect(v.deltaPct).toBeCloseTo((v.worth - 10) / 10, 6);
  });
  it("whole seed set evaluates cleanly", () => {
    PLAYERS.forEach((p) => expect(allFinite(evaluate(p))).toBe(true));
  });
});
