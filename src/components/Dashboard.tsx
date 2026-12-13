"use client";
import { useMemo, useRef, useState } from "react";
import { PLAYERS, type Player } from "@/data/players";
import { TEMPLATE_CSV, parseImport } from "@/lib/importer";
import { ROLE_WEIGHTS, evaluate, type Weights } from "@/lib/valuation";
import { CompareView } from "./CompareView";
import { MethodModal } from "./MethodModal";
import { PlayerDrawer } from "./PlayerDrawer";
import { ValueMapChart } from "./ValueMapChart";
import { WeightStudio } from "./WeightStudio";
import {
  CloseIcon,
  DownloadIcon,
  InfoIcon,
  SearchIcon,
  TeamBadge,
  UploadIcon,
  VerdictBadge,
  VERDICT_STYLE,
  cardCls,
  cr,
  inputCls,
  pc,
  selectCls,
  sg,
  tc,
  type Row,
} from "./ui";

type TabKey = "board" | "map" | "compare";
type SortKey = "deltaPct" | "delta" | "worth" | "price" | "score";

export default function Dashboard() {
  const [tab, setTab] = useState<TabKey>("board");
  const [team, setTeam] = useState("");
  const [role, setRole] = useState("");
  const [nat, setNat] = useState("");
  const [ver, setVer] = useState("");
  const [sort, setSort] = useState<SortKey>("deltaPct");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");
  const [gw, setGw] = useState<Weights | null>(null);
  const [open, setOpen] = useState<Player | null>(null);
  const [ids, setIds] = useState<string[]>([]);
  const [method, setMethod] = useState(false);
  const [q, setQ] = useState("");
  const [custom, setCustom] = useState<Player[]>([]);
  const [notice, setNotice] = useState<{
    tone: "info" | "success" | "warn";
    text: string;
  } | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const all = useMemo(() => [...PLAYERS, ...custom], [custom]);
  const rows: Row[] = useMemo(
    () => all.map((p) => ({ p, v: evaluate(p, gw) })),
    [all, gw]
  );

  const sortValue = (r: Row, k: SortKey) =>
    ({
      worth: r.v.worth,
      price: r.v.price ?? -1,
      delta: r.v.delta ?? -1e9,
      deltaPct: r.v.deltaPct ?? -1e9,
      score: r.v.composite,
    })[k] ?? 0;

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return rows
      .filter(
        (r) =>
          (!query ||
            r.p.name.toLowerCase().includes(query) ||
            r.p.team.toLowerCase().includes(query) ||
            r.p.tag.toLowerCase().includes(query)) &&
          (!team || r.p.team === team) &&
          (!role || r.p.role === role) &&
          (!nat || (nat === "OS") === r.p.overseas) &&
          (!ver || r.v.verdict === ver)
      )
      .sort((a, b) => {
        const diff = sortValue(b, sort) - sortValue(a, sort);
        return sortDir === "desc" ? diff : -diff;
      });
  }, [rows, q, team, role, nat, ver, sort, sortDir]);

  const priced = useMemo(() => rows.filter((r) => r.v.delta != null), [rows]);
  const best = useMemo(
    () => [...priced].sort((a, b) => b.v.delta! - a.v.delta!)[0],
    [priced]
  );
  const worst = useMemo(
    () => [...priced].sort((a, b) => a.v.delta! - b.v.delta!)[0],
    [priced]
  );
  const top = useMemo(
    () => [...rows].sort((a, b) => b.v.worth - a.v.worth)[0],
    [rows]
  );
  const eff = useMemo(
    () =>
      priced.length
        ? priced.reduce((s, r) => s + r.v.efficiency!, 0) / priced.length
        : null,
    [priced]
  );

  const toggle = (id: string) =>
    setIds((x) => (x.includes(id) ? x.filter((i) => i !== id) : [...x, id]));

  const teams = useMemo(
    () => Array.from(new Set(all.map((p) => p.team))).sort(),
    [all]
  );

  const hasFilters = Boolean(q.trim() || team || role || nat || ver);

  const clearFilters = () => {
    setQ("");
    setTeam("");
    setRole("");
    setNat("");
    setVer("");
    setNotice(null);
  };

  const handleSortCol = (col: SortKey) => {
    if (sort === col) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSort(col);
      setSortDir("desc");
    }
  };

  const inspectSearchMatch = () => {
    const t = q.trim().toLowerCase();
    if (!t) {
      setNotice({
        tone: "info",
        text: "Type a player name, team, or role tag to filter or open their scouting card.",
      });
      searchRef.current?.focus();
      return;
    }
    const exact =
      rows.find((r) => r.p.name.toLowerCase() === t) ?? list[0] ?? null;
    if (exact) {
      setNotice(null);
      setOpen(exact.p);
    } else {
      setNotice({
        tone: "warn",
        text: `No player matching “${q.trim()}”. Upload their CSV or JSON stats to analyse them.`,
      });
    }
  };

  const onFile = async (f?: File) => {
    if (!f) return;
    try {
      const { players, errors } = parseImport(await f.text(), f.name);
      if (players.length) {
        setCustom((c) => [
          ...c.filter((x) => !players.some((p) => p.id === x.id)),
          ...players,
        ]);
        setQ(players.length === 1 ? players[0].name : "");
        setOpen(players[0]);
      }
      const summary = [
        players.length
          ? `Imported ${players.length} player${players.length > 1 ? "s" : ""}.`
          : "",
        ...errors.slice(0, 3),
      ]
        .filter(Boolean)
        .join(" ");
      setNotice({
        tone: players.length && !errors.length ? "success" : "warn",
        text: summary || "No rows imported.",
      });
    } catch {
      setNotice({
        tone: "warn",
        text: "Could not read that file. Please use a valid CSV or JSON file.",
      });
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const downloadTemplate = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([TEMPLATE_CSV], { type: "text/csv" }));
    a.download = "ipl-player-template.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const kpiCards: {
    label: string;
    value: string;
    sub: string;
    subTone: string;
    player?: Player;
  }[] = [
    {
      label: "Biggest Bargain",
      value: best?.p.name ?? "—",
      sub: best ? `${sg(best.v.delta)} surplus` : "No priced data",
      subTone: "text-emerald-400",
      player: best?.p,
    },
    {
      label: "Most Overvalued",
      value: worst?.p.name ?? "—",
      sub: worst ? `${sg(worst.v.delta)} vs worth` : "No priced data",
      subTone:
        worst && (worst.v.delta ?? 0) < 0
          ? "text-rose-400"
          : "text-emerald-400",
      player: worst?.p,
    },
    {
      label: "Top Fair Worth",
      value: top?.p.name ?? "—",
      sub: top ? `${cr(top.v.worth)} (${top.p.team})` : "—",
      subTone: "text-sky-400",
      player: top?.p,
    },
    {
      label: "Avg Value Efficiency",
      value: eff == null ? "—" : `${eff.toFixed(2)}×`,
      sub: "mean worth ÷ price",
      subTone: "text-amber-300",
    },
  ];

  const sortArrow = (col: SortKey) =>
    sort === col ? (sortDir === "desc" ? " ↓" : " ↑") : "";

  return (
    <main className="mx-auto max-w-7xl space-y-5 px-4 pt-5 pb-20 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-black text-zinc-950 shadow-lg shadow-emerald-500/20">
              IV
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[26px]">
              IPL Player Value Dashboard
            </h1>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              2026 Auction Intelligence
            </span>
          </div>
          <p className="text-sm text-zinc-400">
            Compare analytical fair worth against auction price paid ·{" "}
            {all.length} players loaded ({custom.length} uploaded)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <nav
            aria-label="Dashboard views"
            className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950/90 p-1"
          >
            {(
              [
                ["board", "Leaderboard"],
                ["map", "Value Map"],
                ["compare", `Compare & Auction (${ids.length})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 sm:text-sm ${
                  tab === k
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setMethod(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700/80 bg-zinc-900/90 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 sm:text-sm"
          >
            <InfoIcon className="h-4 w-4 text-emerald-400" />
            How worth is calculated
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((k) => {
          const clickable = Boolean(k.player);
          return (
            <button
              key={k.label}
              type="button"
              disabled={!clickable}
              onClick={() => k.player && setOpen(k.player)}
              className={`${cardCls} p-4 text-left transition ${
                clickable
                  ? "cursor-pointer hover:border-zinc-700 hover:bg-zinc-900/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
                  : "cursor-default"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
                <span>{k.label}</span>
                {clickable && (
                  <span className="text-[11px] text-zinc-500">Inspect →</span>
                )}
              </div>
              <div className="mt-1 truncate text-lg font-bold text-white">
                {k.value}
              </div>
              <div
                className={`mt-0.5 whitespace-nowrap text-sm font-semibold tabular-nums ${k.subTone}`}
              >
                {k.sub}
              </div>
            </button>
          );
        })}
      </section>

      <WeightStudio gw={gw} setGw={setGw} />

      {tab === "compare" ? (
        <CompareView
          rows={rows}
          ids={ids}
          toggle={toggle}
          setIds={setIds}
          onInspect={setOpen}
        />
      ) : (
        <>
          <section className={`${cardCls} space-y-3 p-4`}>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[15rem] flex-1">
                <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  ref={searchRef}
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    if (notice) setNotice(null);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && inspectSearchMatch()}
                  placeholder="Search player, team (MI, CSK…), or tag (Finisher…)"
                  aria-label="Search players"
                  className={`${inputCls} w-full pl-9 pr-8`}
                />
                {q && (
                  <button
                    type="button"
                    onClick={() => {
                      setQ("");
                      setNotice(null);
                      searchRef.current?.focus();
                    }}
                    aria-label="Clear search query"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                  >
                    <CloseIcon className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={inspectSearchMatch}
                className="cursor-pointer rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
              >
                Quick Inspect
              </button>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
              >
                <UploadIcon className="h-4 w-4 text-emerald-400" />
                Upload CSV / JSON
              </button>

              <button
                type="button"
                onClick={downloadTemplate}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/10 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
              >
                <DownloadIcon className="h-3.5 w-3.5" />
                CSV Template
              </button>

              {custom.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCustom([]);
                    setNotice({
                      tone: "info",
                      text: "Cleared uploaded players; showing seed dataset.",
                    });
                  }}
                  className="cursor-pointer rounded-lg border border-violet-500/30 bg-violet-500/15 px-2.5 py-1.5 text-xs font-medium text-violet-300 transition hover:bg-violet-500/25"
                >
                  Clear Uploaded ({custom.length})
                </button>
              )}

              <input
                ref={fileRef}
                type="file"
                accept=".csv,.json"
                className="hidden"
                onChange={(e) => onFile(e.target.files?.[0])}
              />
            </div>

            {notice && (
              <div
                role="status"
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                  notice.tone === "success"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : notice.tone === "warn"
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                      : "border-sky-500/30 bg-sky-500/10 text-sky-300"
                }`}
              >
                <span>{notice.text}</span>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  aria-label="Dismiss message"
                  className="cursor-pointer rounded p-0.5 opacity-80 hover:opacity-100"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter by team"
                  className={selectCls}
                  value={team}
                  onChange={(e) => setTeam(e.target.value)}
                >
                  <option value="">All teams</option>
                  {teams.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter by role"
                  className={selectCls}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="">All roles</option>
                  {Object.keys(ROLE_WEIGHTS).map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter by nationality"
                  className={selectCls}
                  value={nat}
                  onChange={(e) => setNat(e.target.value)}
                >
                  <option value="">Indian + Overseas</option>
                  <option value="IN">Indian</option>
                  <option value="OS">Overseas</option>
                </select>
                <select
                  aria-label="Filter by verdict"
                  className={selectCls}
                  value={ver}
                  onChange={(e) => setVer(e.target.value)}
                >
                  <option value="">All verdicts</option>
                  {Object.keys(VERDICT_STYLE).map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
                <select
                  aria-label="Sort players"
                  className={selectCls}
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                >
                  <option value="deltaPct">Sort: Δ %</option>
                  <option value="delta">Sort: Δ ₹</option>
                  <option value="worth">Sort: Fair worth</option>
                  <option value="price">Sort: Auction price</option>
                  <option value="score">Sort: Composite score</option>
                </select>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
                  >
                    Clear Filters
                  </button>
                )}
              </div>

              <span className="text-xs tabular-nums text-zinc-400">
                Showing <b className="text-zinc-200">{list.length}</b> of{" "}
                {rows.length} players
              </span>
            </div>
          </section>

          {tab === "map" ? (
            <ValueMapChart rows={list} onSelect={setOpen} />
          ) : (
            <section className={`${cardCls} overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                  <thead className="border-b border-zinc-800 bg-zinc-950/80 text-left text-xs uppercase tracking-wider text-zinc-400">
                    <tr>
                      <th className="w-10 px-3 py-3 text-center">
                        <span className="sr-only">Shortlist</span>✓
                      </th>
                      <th className="px-3 py-3">Player</th>
                      <th className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => handleSortCol("score")}
                          className="cursor-pointer font-semibold uppercase tracking-wider hover:text-white"
                        >
                          Score{sortArrow("score")}
                        </button>
                      </th>
                      <th className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => handleSortCol("worth")}
                          className="cursor-pointer font-semibold uppercase tracking-wider hover:text-white"
                        >
                          Fair worth{sortArrow("worth")}
                        </button>
                      </th>
                      <th className="px-3 py-3">Range</th>
                      <th className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => handleSortCol("price")}
                          className="cursor-pointer font-semibold uppercase tracking-wider hover:text-white"
                        >
                          Price{sortArrow("price")}
                        </button>
                      </th>
                      <th className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => handleSortCol("delta")}
                          className="cursor-pointer font-semibold uppercase tracking-wider hover:text-white"
                        >
                          Δ ₹{sortArrow("delta")}
                        </button>
                      </th>
                      <th className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => handleSortCol("deltaPct")}
                          className="cursor-pointer font-semibold uppercase tracking-wider hover:text-white"
                        >
                          Δ %{sortArrow("deltaPct")}
                        </button>
                      </th>
                      <th className="px-3 py-3">Verdict</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70 tabular-nums">
                    {list.map(({ p, v }) => {
                      const picked = ids.includes(p.id);
                      return (
                        <tr
                          key={p.id}
                          onClick={() => setOpen(p)}
                          className={`cursor-pointer transition hover:bg-zinc-800/45 ${
                            picked ? "bg-emerald-500/[0.04]" : ""
                          }`}
                        >
                          <td
                            className="px-3 py-3 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={picked}
                              aria-label={`Shortlist ${p.name}`}
                              onChange={() => toggle(p.id)}
                              className="h-4 w-4 cursor-pointer rounded border-zinc-700 bg-zinc-900 accent-emerald-500"
                            />
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-white">
                                {p.name}
                              </span>
                              <TeamBadge team={p.team} />
                              {p.id.startsWith("u-") && (
                                <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-medium text-violet-300">
                                  Uploaded
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-xs text-zinc-400">
                              {p.role} · {p.tag} ·{" "}
                              {p.overseas ? "Overseas" : "Indian"}
                            </div>
                          </td>
                          <td
                            className={`px-3 py-3 font-semibold ${tc(v.composite)}`}
                          >
                            {v.composite.toFixed(0)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 font-semibold text-white">
                            {cr(v.worth)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-xs text-zinc-400">
                            {v.min.toFixed(1)}–{v.max.toFixed(1)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-zinc-300">
                            {cr(v.price)}
                          </td>
                          <td
                            className={`whitespace-nowrap px-3 py-3 font-semibold ${
                              v.delta == null
                                ? "text-zinc-500"
                                : v.delta >= 0
                                  ? "text-emerald-400"
                                  : "text-rose-400"
                            }`}
                          >
                            {sg(v.delta)}
                          </td>
                          <td
                            className={`whitespace-nowrap px-3 py-3 font-medium ${
                              v.deltaPct == null
                                ? "text-zinc-500"
                                : v.deltaPct >= 0
                                  ? "text-emerald-300"
                                  : "text-rose-300"
                            }`}
                          >
                            {pc(v.deltaPct)}
                          </td>
                          <td className="px-3 py-3">
                            <VerdictBadge v={v.verdict} />
                          </td>
                        </tr>
                      );
                    })}
                    {list.length === 0 && (
                      <tr>
                        <td colSpan={9} className="p-8 text-center">
                          <p className="text-sm font-medium text-zinc-300">
                            No players match your active filters.
                          </p>
                          <div className="mt-3 flex justify-center gap-2">
                            {hasFilters && (
                              <button
                                type="button"
                                onClick={clearFilters}
                                className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                              >
                                Reset filters
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => fileRef.current?.click()}
                              className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                            >
                              Upload player data
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {open && (
        <PlayerDrawer
          key={open.id}
          p={open}
          gw={gw}
          shortlisted={ids.includes(open.id)}
          onToggleShortlist={toggle}
          onClose={() => setOpen(null)}
        />
      )}
      {method && <MethodModal onClose={() => setMethod(false)} />}
    </main>
  );
}
