/**
 * IMPORT LAYER: turns an uploaded CSV/JSON into `Player` objects the valuation engine understands.
 * Only `name` and `role` are required; every other column falls back to a neutral default.
 * Invalid rows are skipped and reported (never thrown), so one bad row can't break an upload.
 */
import type { Player, Role, Tag } from "@/data/players";

const HEADER = "name,team,role,tag,overseas,age,price,base,runs,sr,avg,bd,bat_balls,pp_sr,mid_sr,death_sr,wkts,eco,dot,death_eco,bowl_balls,consistency,chase,pom,matches,available,trend_2024,trend_2025,trend_2026";
export const TEMPLATE_CSV = [
  HEADER,
  "Example Batter,MI,Batter,Top Order,no,27,9.5,2,520,152,38,20,340,160,145,165,,,,,,70,65,2,14,14,60,68,74",
  "Example Bowler,CSK,Bowler,Death Bowler,yes,29,,2,,,,,,,,,21,8.2,41,9.1,300,66,70,3,14,13,62,66,70",
].join("\n");

const ROLE_ALIAS: Record<string, Role> = {
  batter: "Batter", batsman: "Batter", bat: "Batter", bowler: "Bowler", bowl: "Bowler",
  allrounder: "All-Rounder", ar: "All-Rounder", wicketkeeper: "Wicketkeeper", wk: "Wicketkeeper", keeper: "Wicketkeeper",
};
const TAGS: Tag[] = ["Finisher", "Death Bowler", "PP Bowler", "Spinner", "Pacer", "Top Order", "Keeper", "Pace AR", "Spin AR"];
const DEFAULT_TAG: Record<Role, Tag> = { Batter: "Top Order", Bowler: "Pacer", "All-Rounder": "Pace AR", Wicketkeeper: "Keeper" };
const MAX_ROWS = 200;

/** Minimal RFC-4180-style splitter (quoted fields, escaped quotes, CRLF, BOM). */
export function splitCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cur = "", q = false;
  const t = text.replace(/^\uFEFF/, "");
  const endRow = () => { row.push(cur); cur = ""; if (row.some((c) => c.trim())) rows.push(row); row = []; };
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; endRow(); }
    else cur += ch;
  }
  endRow();
  return rows;
}

function toPlayer(rec: Record<string, string>): Player {
  const get = (k: string) => (rec[k] ?? "").trim();
  const num = (k: string, d: number, min: number, max: number) => {
    const raw = get(k);
    if (raw === "") return d;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < min || n > max) throw new Error(`"${k}" must be a number between ${min} and ${max} (got "${raw}")`);
    return n;
  };
  const name = get("name");
  if (!name) throw new Error("missing name");
  const role = ROLE_ALIAS[get("role").toLowerCase().replace(/[^a-z]/g, "")];
  if (!role) throw new Error(`unknown role "${get("role")}" (use Batter, Bowler, All-Rounder or Wicketkeeper)`);
  const tag = TAGS.find((t) => t.toLowerCase() === get("tag").toLowerCase()) ?? DEFAULT_TAG[role];
  const sr = num("sr", 0, 0, 400);
  const price = get("price") === "" ? null : num("price", 0, 0, 50);
  return {
    id: `u-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, name, team: get("team") || "—", role, tag,
    overseas: /^(1|true|yes|y|overseas)$/i.test(get("overseas")), age: num("age", 27, 15, 50), price, base: num("base", 0.2, 0, 50),
    bat: { runs: num("runs", 0, 0, 2000), sr, avg: num("avg", 0, 0, 200), bd: num("bd", 0, 0, 100), balls: num("bat_balls", 0, 0, 5000),
      ph: [num("pp_sr", sr, 0, 400), num("mid_sr", sr, 0, 400), num("death_sr", sr, 0, 400)] },
    bowl: { wk: num("wkts", 0, 0, 100), eco: num("eco", 0, 0, 30), dot: num("dot", 0, 0, 100), de: num("death_eco", 0, 0, 30), balls: num("bowl_balls", 0, 0, 5000) },
    cl: { cv: num("consistency", 50, 0, 100), ch: num("chase", 50, 0, 100), pom: num("pom", 0, 0, 50), mat: num("matches", 0, 0, 300) },
    avail: num("available", 14, 0, 14),
    trend: [num("trend_2024", 50, 0, 100), num("trend_2025", 50, 0, 100), num("trend_2026", 50, 0, 100)],
  };
}

export function parseImport(text: string, filename = ""): { players: Player[]; errors: string[] } {
  const errors: string[] = [], players: Player[] = [];
  let records: Record<string, string>[] = [];
  const clean = text.replace(/^\uFEFF/, "").trim();
  try {
    if (/\.json$/i.test(filename) || clean.startsWith("[") || clean.startsWith("{")) {
      const data = JSON.parse(clean);
      const arr: unknown[] = Array.isArray(data) ? data : Array.isArray(data?.players) ? data.players : [data];
      records = arr.map((o) => Object.fromEntries(Object.entries((o ?? {}) as object).map(([k, v]) => [k.toLowerCase().trim().replace(/\s+/g, "_"), v == null ? "" : String(v)])));
    } else {
      const [head, ...body] = splitCsv(clean);
      if (!head) return { players, errors: ["File is empty."] };
      const keys = head.map((h) => h.toLowerCase().trim().replace(/\s+/g, "_"));
      records = body.map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ""])));
    }
  } catch {
    return { players, errors: ["Could not parse file. Use the CSV template or a JSON array of player objects."] };
  }
  if (records.length > MAX_ROWS) errors.push(`Only the first ${MAX_ROWS} rows were read.`);
  records.slice(0, MAX_ROWS).forEach((rec, i) => {
    try { players.push(toPlayer(rec)); } catch (e) { errors.push(`Row ${i + 1}: ${(e as Error).message}`); }
  });
  if (!players.length && !errors.length) errors.push("No player rows found.");
  return { players, errors };
}
