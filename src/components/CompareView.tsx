"use client";
import { useState } from "react";
import type { Player } from "@/data/players";
import { CATS, CAT_LABEL } from "@/lib/valuation";
import {
  CloseIcon,
  SparklesIcon,
  TeamBadge,
  VerdictBadge,
  cardCls,
  cr,
  selectCls,
  sg,
  tc,
  type Row,
} from "./ui";

const PURSE = 120;

export function CompareView({
  rows,
  ids,
  toggle,
  setIds,
  onInspect,
}: {
  rows: Row[];
  ids: string[];
  toggle: (id: string) => void;
  setIds: (ids: string[]) => void;
  onInspect: (p: Player) => void;
}) {
  const [addId, setAddId] = useState("");
  const picked = ids
    .map((id) => rows.find((r) => r.p.id === id))
    .filter(Boolean) as Row[];
  const available = rows.filter((r) => !ids.includes(r.p.id));

  const spend = picked.reduce((s, r) => s + (r.v.price ?? r.p.base), 0);
  const worth = picked.reduce((s, r) => s + r.v.worth, 0);
  const left = PURSE - spend;
  const pctUsed = Math.min(100, Math.round((spend / PURSE) * 100));
  const os = picked.filter((r) => r.p.overseas).length;
  const net = worth - spend;

  const roleCounts = (
    ["Batter", "Wicketkeeper", "All-Rounder", "Bowler"] as const
  ).map((role) => ({
    role,
    count: picked.filter((r) => r.p.role === role).length,
  }));

  const autoFillBestXI = () => {
    const sorted = [...rows].sort((a, b) => {
      const da = a.v.delta ?? a.v.worth - a.p.base;
      const db = b.v.delta ?? b.v.worth - b.p.base;
      return db - da;
    });
    const next: string[] = [];
    let budget = PURSE;
    let overseas = 0;
    for (const r of sorted) {
      if (next.length >= 11) break;
      const cost = r.v.price ?? r.p.base;
      if (cost > budget) continue;
      if (r.p.overseas && overseas >= 4) continue;
      next.push(r.p.id);
      budget -= cost;
      if (r.p.overseas) overseas++;
    }
    setIds(next);
  };

  const handleAdd = () => {
    const target = addId || available[0]?.p.id;
    if (!target) return;
    if (!ids.includes(target)) setIds([...ids, target]);
    setAddId("");
  };

  const headToHead = picked.slice(0, 4);

  return (
    <div className="space-y-4">
      <div className={`${cardCls} p-4 sm:p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              Mock Auction Purse &amp; Squad Builder
            </h2>
            <p className="text-xs text-zinc-400">
              ₹{PURSE} Cr salary cap · max 4 overseas slots · unpriced players
              counted at base price
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={autoFillBestXI}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
            >
              <SparklesIcon className="h-3.5 w-3.5" />
              Auto-Fill Best Value XI
            </button>
            {picked.length > 0 && (
              <button
                type="button"
                onClick={() => setIds([])}
                className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
              >
                Clear Shortlist
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3">
            <div className="text-xs text-zinc-400">Purse Spent</div>
            <div className="mt-0.5 whitespace-nowrap text-lg font-bold tabular-nums text-white">
              {cr(spend)}{" "}
              <span className="text-xs font-normal text-zinc-400">
                / ₹{PURSE} Cr
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3">
            <div className="text-xs text-zinc-400">Purse Remaining</div>
            <div
              className={`mt-0.5 whitespace-nowrap text-lg font-bold tabular-nums ${
                left < 0 ? "text-rose-400" : "text-emerald-400"
              }`}
            >
              {cr(left)}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3">
            <div className="text-xs text-zinc-400">Squad &amp; Overseas</div>
            <div className="mt-0.5 whitespace-nowrap text-lg font-bold tabular-nums text-white">
              <span className={picked.length > 11 ? "text-amber-400" : ""}>
                {picked.length}/11
              </span>
              <span className="mx-2 text-zinc-600">·</span>
              <span className={os > 4 ? "text-rose-400" : "text-sky-300"}>
                {os}/4 OS
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3">
            <div className="text-xs text-zinc-400">Combined Fair Worth</div>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5 tabular-nums">
              <span className="whitespace-nowrap text-lg font-bold text-white">
                {cr(worth)}
              </span>
              <span
                className={`whitespace-nowrap text-xs font-semibold ${
                  net >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                ({sg(net)})
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3">
          <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
            <span>Purse Utilization</span>
            <span className="tabular-nums">{pctUsed}% used</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
            <div
              className={`h-full rounded-full transition-all ${
                left < 0
                  ? "bg-rose-500"
                  : pctUsed > 85
                    ? "bg-amber-400"
                    : "bg-emerald-500"
              }`}
              style={{ width: `${pctUsed}%` }}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-3">
          <div className="flex flex-wrap gap-2 text-xs text-zinc-400">
            {roleCounts.map((rc) => (
              <span
                key={rc.role}
                className="rounded-md border border-zinc-800 bg-zinc-950/70 px-2 py-1 tabular-nums"
              >
                {rc.role}: <b className="text-zinc-200">{rc.count}</b>
              </span>
            ))}
          </div>

          {available.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                value={addId || available[0]?.p.id || ""}
                onChange={(e) => setAddId(e.target.value)}
                aria-label="Add player to shortlist"
                className={selectCls}
              >
                {available.map((r) => (
                  <option key={r.p.id} value={r.p.id}>
                    {r.p.name} ({r.p.team} · {cr(r.v.price ?? r.p.base)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAdd}
                className="cursor-pointer rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
              >
                + Add Player
              </button>
            </div>
          )}
        </div>

        {picked.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {picked.map((r) => (
              <div
                key={r.p.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700/80 bg-zinc-950/90 py-1 pl-2.5 pr-1.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => onInspect(r.p)}
                  className="cursor-pointer font-medium text-zinc-200 hover:text-emerald-300"
                >
                  {r.p.name}
                </button>
                <span className="tabular-nums text-zinc-500">
                  {cr(r.v.price ?? r.p.base)}
                </span>
                <button
                  type="button"
                  onClick={() => toggle(r.p.id)}
                  aria-label={`Remove ${r.p.name} from shortlist`}
                  className="cursor-pointer rounded-full p-0.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-rose-300"
                >
                  <CloseIcon className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {picked.length === 0 ? (
        <div className={`${cardCls} p-8 text-center`}>
          <p className="text-sm font-medium text-zinc-200">
            Your auction shortlist is empty.
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Tick players in the Leaderboard, add players above, or click{" "}
            <span className="text-emerald-300">Auto-Fill Best Value XI</span> to
            simulate an optimal squad.
          </p>
        </div>
      ) : (
        <div className={`${cardCls} overflow-x-auto p-4 sm:p-5`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              Head-to-Head Comparison{" "}
              <span className="font-normal text-zinc-400">
                (showing {headToHead.length} of {picked.length} shortlisted)
              </span>
            </h3>
            {picked.length > 4 && (
              <span className="text-xs text-amber-300">
                Top 4 shortlisted players shown side-by-side
              </span>
            )}
          </div>
          <table className="w-full min-w-[540px] text-sm">
            <thead className="border-b border-zinc-800 text-left text-xs text-zinc-400">
              <tr>
                <th className="py-2 pr-4 font-medium">Metric</th>
                {headToHead.map((r) => (
                  <th key={r.p.id} className="px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onInspect(r.p)}
                        className="cursor-pointer text-left font-semibold text-white hover:text-emerald-300"
                      >
                        {r.p.name}
                      </button>
                      <TeamBadge team={r.p.team} />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70 tabular-nums">
              {CATS.map((c) => {
                const maxVal = Math.max(
                  ...headToHead.map((r) => r.v.scores[c] ?? -1)
                );
                return (
                  <tr key={c}>
                    <td className="py-2.5 pr-4 text-zinc-400">
                      {CAT_LABEL[c]}
                    </td>
                    {headToHead.map((r) => {
                      const s = r.v.scores[c];
                      const best = s != null && s === maxVal && maxVal > 0;
                      return (
                        <td
                          key={r.p.id}
                          className={`px-3 py-2.5 font-medium ${tc(s)}`}
                        >
                          {s == null ? "N/A" : s.toFixed(0)}
                          {best && headToHead.length > 1 && (
                            <span className="ml-1.5 rounded bg-emerald-500/15 px-1 py-0.5 text-[10px] text-emerald-300">
                              Best
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">Composite Score</td>
                {headToHead.map((r) => (
                  <td
                    key={r.p.id}
                    className={`px-3 py-2.5 font-semibold ${tc(r.v.composite)}`}
                  >
                    {r.v.composite.toFixed(0)} / 100
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">Fair Worth</td>
                {headToHead.map((r) => (
                  <td
                    key={r.p.id}
                    className="whitespace-nowrap px-3 py-2.5 font-semibold text-white"
                  >
                    {cr(r.v.worth)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">Auction Price</td>
                {headToHead.map((r) => (
                  <td
                    key={r.p.id}
                    className="whitespace-nowrap px-3 py-2.5 text-zinc-300"
                  >
                    {cr(r.v.price)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">
                  Worth per ₹1 Cr Paid
                </td>
                {headToHead.map((r) => (
                  <td
                    key={r.p.id}
                    className="whitespace-nowrap px-3 py-2.5 font-semibold text-emerald-300"
                  >
                    {r.v.efficiency == null
                      ? "—"
                      : `₹${r.v.efficiency.toFixed(2)} Cr`}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">Verdict</td>
                {headToHead.map((r) => (
                  <td key={r.p.id} className="px-3 py-2.5">
                    <VerdictBadge v={r.v.verdict} />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
