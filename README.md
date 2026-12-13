# IPL Player Value Dashboard

Interactive cricket analytics and auction intelligence dashboard built with **Next.js 16**, **React 19**, **Tailwind CSS**, and **Recharts**. It compares each player's analytical **Fair Worth (₹ Cr)** against their **Auction Price Paid** using role-aware weights, small-sample shrinkage, live weight simulation, an interactive Value Map scatter chart, and a ₹120 Cr mock auction XI builder.

---

## Prerequisites

- **Node.js** `v18.18+` or `v20+` / `v24+` (tested on `v24.11.1`)
- **npm** (included with Node.js)

---

## Project Structure

- `src/app/` — Next.js App Router entry (`layout.tsx`, `page.tsx`, `globals.css`)
- `src/components/` — Modular dashboard UI:
  - `Dashboard.tsx` — Main workspace, KPI cards, search/filter/import bar, sortable leaderboard
  - `WeightStudio.tsx` — Strategy presets & live 5-category weight sliders
  - `ValueMapChart.tsx` — Interactive Fair Worth vs. Auction Price scatter plot
  - `PlayerDrawer.tsx` — Slide-over scouting profile with radar chart, 3-year trend, & what-if simulator
  - `CompareView.tsx` — ₹120 Cr mock auction purse tracker, Auto-Fill Best Value XI, & head-to-head comparison
  - `MethodModal.tsx` — Transparent valuation formula breakdown
  - `ui.tsx` — Shared formatters, badges, and SVG icons
- `src/lib/valuation.ts` — Pure valuation engine (`evaluate`, `categoryScores`, `scale`, `shrink`)
- `src/lib/importer.ts` — CSV/JSON player import parser and CSV template generator
- `src/data/players.ts` — Illustrative 2026 IPL player seed dataset
- `next.config.mjs` — Configures `allowedDevOrigins`, `devIndicators`, and `experimental.turbopackPluginRuntimeStrategy: "workerThreads"` for reliable Windows builds

---

## Setup & Installation

1. Open a terminal in the project folder:
   ```powershell
   cd c:\Users\himes\Downloads\ipl-value-dashboard
   ```
2. Install dependencies (if not already installed):
   ```powershell
   npm install
   ```

---

## Running the App

### Development Mode (Hot Reload)
```powershell
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

> If port `3000` is already in use, start on another port:
> ```powershell
> npx next dev -p 3005
> ```

### Production Build & Start
```powershell
npm run build
npm run start
```
Then open **[http://localhost:3000](http://localhost:3000)** (or use `npx next start -p 3005` for port `3005`).

---

## Testing & Verification

### 1. TypeScript Type Check
```powershell
npm run typecheck
```

### 2. Unit Tests (Vitest — Valuation Engine & CSV/JSON Importer)
```powershell
npm test
```

### 3. Production Build Check
```powershell
npm run build
```

### 4. Manual UI Verification Checklist
- **KPI Cards**: Click *Biggest Bargain*, *Most Overvalued*, or *Top Fair Worth* to open that player's scouting drawer.
- **Live Valuation Weights**: Switch presets (*Role-Aware*, *Power Batting*, *Bowling Attack*, *Moneyball & Trend*) or drag any slider and click *Reset*.
- **Leaderboard & Sorting**: Click column headers (*Score*, *Fair worth*, *Price*, *Δ ₹*, *Δ %*) to sort ascending/descending; use the `✓` checkbox to shortlist players.
- **Search, Filters & CSV/JSON Upload**: Search by name/team/tag, click *Quick Inspect* or `×`, filter by team/role/nationality/verdict, download the *CSV Template*, or upload custom CSV/JSON player rows.
- **Value Map**: Switch to the *Value Map* tab and click any scatter point to inspect that player.
- **Compare & Auction**: Switch to *Compare & Auction*, click *Auto-Fill Best Value XI*, add/remove players, and review the ₹120 Cr purse meter and head-to-head table.
- **Player Drawer & Methodology Modal**: Press `Esc` or click `✕` / *Got it* to close overlays.
