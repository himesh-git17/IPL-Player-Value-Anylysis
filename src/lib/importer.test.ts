import { describe, expect, it } from "vitest";
import { TEMPLATE_CSV, parseImport, splitCsv } from "./importer";
import { evaluate } from "./valuation";

describe("parseImport", () => {
  it("parses the template into valid, evaluable players", () => {
    const { players, errors } = parseImport(TEMPLATE_CSV, "t.csv");
    expect(errors).toEqual([]);
    expect(players.map((p) => p.name)).toEqual(["Example Batter", "Example Bowler"]);
    expect(players[1].price).toBeNull();
    players.forEach((p) => expect(Number.isFinite(evaluate(p).worth)).toBe(true));
  });
  it("only name and role are required; defaults are neutral", () => {
    const { players } = parseImport("name,role\nSolo,wk");
    expect(players[0].role).toBe("Wicketkeeper");
    expect(Number.isFinite(evaluate(players[0]).worth)).toBe(true);
  });
  it("reports bad rows without dropping good ones", () => {
    const { players, errors } = parseImport("name,role,sr\nA,Batter,abc\n,Batter,100\nB,Spinner,100\nC,Bowler,120");
    expect(players.map((p) => p.name)).toEqual(["C"]);
    expect(errors).toHaveLength(3);
  });
  it("handles quoted commas, CRLF and BOM", () => {
    expect(splitCsv('\uFEFFa,b\r\n"x, y",2\r\n')).toEqual([["a", "b"], ["x, y", "2"]]);
  });
  it("accepts JSON arrays and { players: [] }", () => {
    expect(parseImport('[{"Name":"J","Role":"Bowler","Wkts":10,"Bowl Balls":120}]', "a.json").players[0].bowl.wk).toBe(10);
    expect(parseImport('{"players":[{"name":"K","role":"AR"}]}').players[0].role).toBe("All-Rounder");
  });
  it("rejects garbage and empty input cleanly", () => {
    expect(parseImport("{oops", "a.json").errors.length).toBe(1);
    expect(parseImport("").errors.length).toBe(1);
  });
});
