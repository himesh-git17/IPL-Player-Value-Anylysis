/**
 * DATA LAYER. All figures below are ILLUSTRATIVE seed data (fictional players), not official stats.
 *
 * Plugging in real data:
 *  - Season stats CSV  -> parse (papaparse / csv-parse) and map each row to `Player` in a loader
 *    e.g. src/data/load.ts: runs, SR, avg, boundary%, phase SR from ball-by-ball aggregates.
 *  - Ball-by-ball (Cricsheet): aggregate per batter/bowler/phase (overs 1-6 / 7-15 / 16-20),
 *    dot-ball %, death economy, then fill `bat`, `bowl`, `cl`.
 *  - Auction CSV: join on player name/id for `price` (₹ Cr) and `base`. Leave `price: null` if unsold/unknown.
 * Replace `PLAYERS` export with the loader result; the valuation engine needs no changes.
 */
export type Role = "Batter" | "Bowler" | "All-Rounder" | "Wicketkeeper";
export type Tag = "Finisher" | "Death Bowler" | "PP Bowler" | "Spinner" | "Pacer" | "Top Order" | "Keeper" | "Pace AR" | "Spin AR";

export interface Player {
  id: string; name: string; team: string; role: Role; tag: Tag; overseas: boolean; age: number;
  price: number | null; // actual auction/contract price, ₹ Cr (null = missing)
  base: number;         // base price, ₹ Cr
  bat: { runs: number; sr: number; avg: number; bd: number; balls: number; ph: [number, number, number] }; // bd = boundary-ball %, ph = SR in powerplay/middle/death
  bowl: { wk: number; eco: number; dot: number; de: number; balls: number };                                // dot = dot-ball %, de = death-over economy
  cl: { cv: number; ch: number; pom: number; mat: number }; // cv consistency 0-100, ch chase/knockout impact 0-100, player-of-match count, matches
  avail: number;        // matches available last season (of 14)
  trend: [number, number, number]; // impact index 0-100 for seasons 2024, 2025, 2026
}

const p = (id: string, name: string, team: string, role: Role, tag: Tag, os: 0 | 1, age: number, price: number | null, base: number,
  b: number[], w: number[], c: number[], avail: number, trend: [number, number, number]): Player => ({
  id, name, team, role, tag, overseas: !!os, age, price, base,
  bat: { runs: b[0], sr: b[1], avg: b[2], bd: b[3], balls: b[4], ph: [b[5], b[6], b[7]] },
  bowl: { wk: w[0], eco: w[1], dot: w[2], de: w[3], balls: w[4] },
  cl: { cv: c[0], ch: c[1], pom: c[2], mat: c[3] }, avail, trend,
});
const N = [0, 0, 0, 0, 0, 0, 0, 0], Z = [0, 0, 0, 0, 0];

export const PLAYERS: Player[] = [
  p("p1", "Aarav Mehta", "MI", "Batter", "Top Order", 0, 27, 12.5, 2, [610, 148, 43, 19, 412, 150, 142, 160], Z, [74, 70, 3, 14], 14, [68, 74, 80]),
  p("p2", "Kabir Rao", "CSK", "Batter", "Finisher", 0, 31, 14, 2, [380, 186, 38, 24, 204, 130, 170, 205], Z, [55, 72, 1, 14], 14, [70, 72, 66]),
  p("p3", "Dylan Hart", "RCB", "Batter", "Top Order", 1, 29, 11.75, 2, [540, 155, 36, 21, 348, 165, 148, 168], Z, [62, 58, 2, 13], 11, [75, 72, 70]),
  p("p4", "Rohan Iyer", "KKR", "Wicketkeeper", "Keeper", 0, 24, 6, 0.5, [450, 162, 34, 20, 278, 170, 150, 172], Z, [66, 68, 2, 14], 14, [48, 60, 76]),
  p("p5", "Sameer Qadri", "SRH", "Wicketkeeper", "Keeper", 1, 33, 9, 2, [300, 138, 24, 15, 217, 140, 130, 150], Z, [40, 35, 0, 10], 8, [72, 60, 45]),
  p("p6", "Jasper Cole", "GT", "Bowler", "Death Bowler", 1, 28, 10, 2, N, [24, 8.1, 42, 8.9, 320], [70, 75, 4, 14], 14, [70, 75, 80]),
  p("p7", "Tejas Nair", "MI", "Bowler", "PP Bowler", 0, 26, 8, 1, N, [19, 7.7, 46, 9.8, 300], [60, 66, 2, 14], 14, [60, 66, 72]),
  p("p8", "Imran Siddiqui", "LSG", "Bowler", "Spinner", 0, 22, 0.4, 0.2, N, [18, 7.2, 40, 9.4, 288], [64, 62, 1, 13], 13, [40, 58, 76]),
  p("p9", "Marcus Doyle", "PBKS", "Bowler", "Pacer", 1, 34, 12, 2, N, [11, 9.6, 30, 11.8, 210], [78, 70, 1, 8], 8, [78, 70, 55]),
  p("p10", "Vihaan Kulkarni", "RR", "All-Rounder", "Pace AR", 0, 25, 15, 1, [330, 170, 30, 22, 194, 150, 160, 190], [16, 9, 34, 10.4, 180], [60, 62, 2, 14], 14, [55, 66, 70]),
  p("p11", "Liam Fraser", "DC", "All-Rounder", "Spin AR", 1, 30, 7.5, 1.5, [260, 142, 26, 16, 183, 130, 140, 160], [14, 7.6, 42, 9.2, 252], [58, 56, 1, 13], 13, [58, 60, 62]),
  p("p12", "Nikhil Joshi", "GT", "All-Rounder", "Pace AR", 0, 20, null, 0.3, [210, 158, 28, 18, 133, 140, 155, 180], [9, 8.4, 38, 10, 120], [50, 55, 1, 10], 10, [30, 45, 62]),
  p("p13", "Siddharth Rane", "SRH", "Batter", "Top Order", 0, 36, 7.5, 1, [310, 126, 24, 14, 246, 128, 120, 138], Z, [42, 40, 0, 10], 10, [78, 66, 52]),
  p("p14", "Aditya Pawar", "PBKS", "Batter", "Finisher", 0, 23, 0.5, 0.3, [240, 172, 32, 21, 140, 120, 165, 200], Z, [58, 60, 1, 9], 9, [42, 55, 70]),
  p("p15", "Farhan Ali", "KKR", "Bowler", "Spinner", 0, 29, 6.5, 1, N, [17, 7.4, 41, 9.6, 300], [64, 66, 1, 14], 14, [64, 66, 66]),
  p("p16", "Zane Whitfield", "RCB", "All-Rounder", "Pace AR", 1, 27, 17.5, 2, [280, 164, 28, 20, 170, 140, 160, 188], [12, 9.4, 31, 10.9, 150], [50, 48, 1, 12], 12, [60, 62, 58]),
  p("p17", "Pranav Desai", "LSG", "Wicketkeeper", "Keeper", 0, 28, 3.2, 1, [420, 150, 32, 18, 280, 150, 145, 165], Z, [60, 62, 2, 14], 14, [60, 62, 66]),
  p("p18", "Rishi Bedi", "MI", "Bowler", "Pacer", 0, 30, 5, 1, N, [20, 8.3, 38, 10.2, 336], [60, 62, 2, 14], 14, [66, 68, 70]),
];
