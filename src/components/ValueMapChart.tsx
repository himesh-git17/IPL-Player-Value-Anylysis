"use client";
import {
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Player } from "@/data/players";
import { VERDICT_STYLE, cardCls, cr, sg, type Row } from "./ui";

interface Point {
  id: string;
  name: string;
  team: string;
  role: string;
  price: number;
  worth: number;
  delta: number;
  verdict: string;
  player: Player;
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: Point }[];
}) {
  if (!active || !payload?.length) return null;
  const pt = payload[0].payload;
  return (
    <div className="rounded-xl border border-zinc-700/80 bg-zinc-950/95 px-3.5 py-2.5 text-xs shadow-xl">
      <div className="font-semibold text-white">
        {pt.name}{" "}
        <span className="font-normal text-zinc-400">
          ({pt.team} · {pt.role})
        </span>
      </div>
      <div className="mt-1.5 space-y-0.5 tabular-nums text-zinc-300">
        <div>
          Auction Price: <b className="text-white">{cr(pt.price)}</b>
        </div>
        <div>
          Fair Worth: <b className="text-emerald-300">{cr(pt.worth)}</b>
        </div>
        <div>
          Delta:{" "}
          <b className={pt.delta >= 0 ? "text-emerald-400" : "text-rose-400"}>
            {sg(pt.delta)}
          </b>
        </div>
      </div>
      <div className="mt-1.5 text-[11px] text-zinc-400">
        Click dot to inspect profile
      </div>
    </div>
  );
}

export function ValueMapChart({
  rows,
  onSelect,
}: {
  rows: Row[];
  onSelect: (p: Player) => void;
}) {
  const points: Point[] = rows
    .filter((r) => r.v.price != null)
    .map((r) => ({
      id: r.p.id,
      name: r.p.name,
      team: r.p.team,
      role: r.p.role,
      price: Number(r.v.price!.toFixed(2)),
      worth: Number(r.v.worth.toFixed(2)),
      delta: r.v.delta ?? 0,
      verdict: r.v.verdict,
      player: r.p,
    }));

  const maxAxis = Math.max(
    20,
    Math.ceil(
      Math.max(...points.map((pt) => Math.max(pt.price, pt.worth)), 18) / 2
    ) * 2
  );

  return (
    <section className={`${cardCls} p-4 sm:p-5`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            Auction Value Map — Fair Worth vs. Price Paid
          </h2>
          <p className="text-xs text-zinc-400">
            Players above the diagonal line return surplus value relative to
            their auction price. Click any dot to open their scouting drawer.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-zinc-300">
          {[
            "Steal / Undervalued",
            "Breakout Candidate",
            "Fairly Priced",
            "Overpaid / Hype Tax",
          ].map((v) => (
            <span key={v} className="inline-flex items-center gap-1.5">
              <span
                className={`h-2.5 w-2.5 rounded-full ${VERDICT_STYLE[v].dot}`}
              />
              {v.split(" / ")[0]}
            </span>
          ))}
        </div>
      </div>

      {points.length === 0 ? (
        <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-zinc-800 text-sm text-zinc-500">
          No priced players match the current filters.
        </div>
      ) : (
        <div className="h-80 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ScatterChart margin={{ top: 12, right: 20, bottom: 20, left: 4 }}>
              <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
              <XAxis
                type="number"
                dataKey="price"
                name="Price"
                domain={[0, maxAxis]}
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                stroke="#3f3f46"
                tickFormatter={(v) => `₹${v}`}
                label={{
                  value: "Auction Price (₹ Cr)",
                  position: "insideBottom",
                  offset: -10,
                  fill: "#71717a",
                  fontSize: 11,
                }}
              />
              <YAxis
                type="number"
                dataKey="worth"
                name="Fair Worth"
                domain={[0, maxAxis]}
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                stroke="#3f3f46"
                tickFormatter={(v) => `₹${v}`}
                label={{
                  value: "Fair Worth (₹ Cr)",
                  angle: -90,
                  position: "insideLeft",
                  fill: "#71717a",
                  fontSize: 11,
                }}
              />
              <Tooltip
                cursor={{ strokeDasharray: "3 3", stroke: "#52525b" }}
                content={<CustomTooltip />}
              />
              <ReferenceLine
                segment={[
                  { x: 0, y: 0 },
                  { x: maxAxis, y: maxAxis },
                ]}
                stroke="#52525b"
                strokeDasharray="5 5"
              />
              <Scatter
                data={points}
                onClick={(entry) => {
                  const pt = (entry as unknown as { payload?: Point })?.payload;
                  if (pt?.player) onSelect(pt.player);
                }}
                className="cursor-pointer"
              >
                {points.map((pt) => (
                  <Cell
                    key={pt.id}
                    fill={VERDICT_STYLE[pt.verdict]?.hex ?? "#a1a1aa"}
                    fillOpacity={0.85}
                    stroke="#09090b"
                    strokeWidth={1.5}
                  />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
