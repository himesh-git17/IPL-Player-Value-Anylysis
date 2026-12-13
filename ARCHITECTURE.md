# IPL Player Value Dashboard — Architecture & Code Reference

This document explains the full system architecture, repository structure, and module-by-module implementation of the **IPL Player Value Dashboard**.

---

## 1. High-Level Architecture & Data Flow

The project uses a clean **4-layer unidirectional architecture** inside a Next.js App Router application:

1. **Data Layer (`src/data/players.ts`)**: Defines the `Player`, `Role`, and `Tag` TypeScript domain types along with the illustrative `PLAYERS` seed array (18 players).
2. **Import Layer (`src/lib/importer.ts`)**: Parses user-uploaded `.csv` or `.json` files into validated `Player` objects (`parseImport`) and provides a downloadable `TEMPLATE_CSV`.
3. **Valuation Engine (`src/lib/valuation.ts`)**: Pure, side-effect-free scoring and pricing functions (`categoryScores`, `evaluate`, `scale`, `shrink`, `tierOf`) that transform any `Player` + optional `Weights` override into a `Valuation` (`scores`, `tiers`, `composite`, `worth`, `min`, `max`, `confidence`, `delta`, `deltaPct`, `efficiency`, `verdict`).
4. **Presentation Layer (`src/app/*` & `src/components/*`)**: Client-side interactive state managed in `Dashboard.tsx` and rendered through specialized UI modules (`WeightStudio`, `ValueMapChart`, `PlayerDrawer`, `CompareView`, `MethodModal`, and `ui`).

```mermaid
flowchart TD
  A["Seed Dataset (src/data/players.ts)"] --> D["Dashboard State (src/components/Dashboard.tsx)"]
  B["CSV / JSON Upload (src/lib/importer.ts)"] --> D
  C["Live Weight Presets / Sliders (WeightStudio.tsx)"] --> D
  D --> E["Pure Valuation Engine (src/lib/valuation.ts)"]
  E --> F["KPI Summary & Leaderboard Table"]
  E --> G["Value Map Scatter Chart (ValueMapChart.tsx)"]
  E --> H["Compare & Auction XI Builder (CompareView.tsx)"]
  E --> I["Player Scouting Drawer (PlayerDrawer.tsx)"]
  J["Methodology Modal (MethodModal.tsx)"] --> D
```

---

## 2. Project Directory & File Structure

```text
ipl-value-dashboard/
├── .gitignore                 # Excludes node_modules and .next
├── AGENTS.md                  # Next.js agent rules / upgrade reminder metadata
├── ARCHITECTURE.md            # This architecture and code reference
├── README.md                  # Setup, run, and verification guide
├── next-env.d.ts              # Next.js TypeScript ambient declarations
├── next.config.mjs            # Next.js 16 runtime, dev origins, & Turbopack config
├── package.json               # Dependencies and npm scripts
├── package-lock.json          # Locked dependency tree
├── postcss.config.js          # PostCSS plugins (tailwindcss, autoprefixer)
├── tailwind.config.ts         # Tailwind CSS content globs
├── tsconfig.json              # TypeScript compiler options and @/* path alias
├── vitest.config.ts           # Vitest configuration (node env + @/* alias)
└── src/
    ├── app/
    │   ├── globals.css        # Tailwind directives, dark theme background, custom slider CSS
    │   ├── layout.tsx         # Root HTML/body wrapper and page metadata
    │   └── page.tsx           # Root route rendering <Dashboard />
    ├── components/
    │   ├── CompareView.tsx    # Mock ₹120 Cr auction purse, Auto-Fill XI, & head-to-head table
    │   ├── Dashboard.tsx      # Main orchestrator: header, KPIs, filters, upload, leaderboard
    │   ├── MethodModal.tsx    # Formula & methodology explainer modal
    │   ├── PlayerDrawer.tsx   # Slide-over scouting profile, Recharts radar/line, what-if simulator
    │   ├── ValueMapChart.tsx  # Recharts Fair Worth vs. Price scatter plot
    │   ├── WeightStudio.tsx   # Strategy presets and aligned 5-category weight sliders
    │   └── ui.tsx             # Shared formatters, team/verdict badges, styles, & SVG icons
    ├── data/
    │   └── players.ts         # Player/Role/Tag types & 18 illustrative IPL seed players
    └── lib/
        ├── importer.ts        # RFC-4180 CSV & JSON parser, validation, & template CSV
        ├── importer.test.ts   # 6 unit tests for CSV/JSON parsing & error resilience
        ├── valuation.ts       # Pure scoring, shrinkage, worth curve, & verdict logic
        └── valuation.test.ts  # 12 unit tests for math, edge cases, and verdicts
```

---

## 3. Configuration & Build Layer

### `package.json`
- **Core dependencies**: `next` (`^16.5.1`), `react` (`^19.3.1`), `react-dom` (`^19.3.1`), and `recharts` (`^3.11.3`).
- **Dev tooling**: `typescript`, `tailwindcss`, `postcss`, `autoprefixer`, `vite`, `vitest`, and React/Node type packages.
- **Scripts**:
  - `dev`: Starts Next.js development server (`next dev`).
  - `build`: Compiles production bundle (`next build`).
  - `start`: Serves the built app (`next start`).
  - `typecheck`: Runs strict TypeScript validation (`tsc --noEmit`).
  - `test`: Runs unit tests once via Vitest (`vitest run`).

### `next.config.mjs`
- `allowedDevOrigins`: Permits dev/HMR requests from `["192.168.56.1", "localhost", "127.0.0.1"]` so opening the server via either localhost or local network IP does not block client assets.
- `devIndicators.position`: Moves the Next.js development badge to `"bottom-right"` so it does not overlap the leftmost table checkbox column.
- `experimental.turbopackPluginRuntimeStrategy: "workerThreads"`: Runs PostCSS/loader evaluation inside worker threads instead of spawning socket-connected child processes, preventing Windows sandbox/firewall `EACCES 127.0.0.1` failures during `next build`.

### `tsconfig.json`, `tailwind.config.ts`, `postcss.config.js`, `vitest.config.ts`
- `tsconfig.json` enables `strict: true`, `noEmit: true`, `jsx: "react-jsx"`, and maps `@/*` to `./src/*`.
- `tailwind.config.ts` scans `./src/**/*.{ts,tsx}`.
- `postcss.config.js` registers `tailwindcss` and `autoprefixer`.
- `vitest.config.ts` mirrors the `@` alias to `src` and uses `environment: "node"` for fast pure-function unit testing.

---

## 4. App Router & Styling Entrypoints (`src/app/`)

### `src/app/layout.tsx`
- Exports `metadata` (`title`, `description`) for the document head.
- Defines `RootLayout`, rendering `<html lang="en" className="dark">` and `<body className="min-h-screen font-sans">{children}</body>`.

### `src/app/page.tsx`
- Server Component entry for `/` that imports and renders `<Dashboard />` from `@/components/Dashboard`.

### `src/app/globals.css`
- Loads `@tailwind base`, `@tailwind components`, and `@tailwind utilities`.
- Sets `color-scheme: dark`, a deep slate/obsidian base (`#070b12`), subtle emerald/sky radial top gradients, and tabular numerals (`font-feature-settings: "tnum", ...`) so numeric columns align vertically.
- Defines `.ipl-slider` styling (`-webkit-appearance: none` and `::-webkit-slider-thumb` / `::-moz-range-thumb`) for consistent cross-browser range sliders.

---

## 5. Data Layer (`src/data/players.ts`)

### Types
- `Role`: `"Batter" | "Bowler" | "All-Rounder" | "Wicketkeeper"`.
- `Tag`: `"Finisher" | "Death Bowler" | "PP Bowler" | "Spinner" | "Pacer" | "Top Order" | "Keeper" | "Pace AR" | "Spin AR"`.
- `Player`:
  - Identity & contract: `id`, `name`, `team`, `role`, `tag`, `overseas` (boolean), `age`, `price` (`number | null`, in ₹ Cr), `base` (base price in ₹ Cr).
  - `bat`: `{ runs, sr, avg, bd, balls, ph: [pp, mid, death] }` (where `bd` is boundary-ball %, and `ph` holds phase strike rates).
  - `bowl`: `{ wk, eco, dot, de, balls }` (where `dot` is dot-ball %, and `de` is death-over economy).
  - `cl`: `{ cv, ch, pom, mat }` (consistency 0–100, chase/knockout impact 0–100, player-of-the-match awards, matches played).
  - `avail`: Matches available out of 14.
  - `trend`: `[number, number, number]` impact index across `2024`, `2025`, `2026`.

### Seed Data (`PLAYERS`)
- Compact factory helper `p(...)` along with zero-tuples `N` (batting) and `Z` (bowling) populates 18 illustrative players (`p1`–`p18`) spanning all four roles, domestic/overseas slots, priced contracts, and one unpriced player (`p12` Nikhil Joshi, `price: null`).

---

## 6. Valuation Engine & Importer (`src/lib/`)

### `src/lib/valuation.ts`
Pure functions with zero UI dependencies, engineered never to produce `NaN` or `Infinity`.

- **Constants**:
  - `CATS`: `["batting", "bowling", "consistency", "scarcity", "market"]`.
  - `CAT_LABEL`: Human-readable category titles.
  - `ROLE_WEIGHTS`: Tailored category weights per `Role` (e.g., Batters put `0.4` on batting and `0` on bowling; Bowlers put `0.4` on bowling and `0` on batting).
  - `TIERS`: `{ elite: 75, solid: 55 }`.
  - `VERDICT_BAND`: `0.25` (±25% price delta threshold).
  - `WORTH`: `{ floor: 0.3, ceil: 24, power: 2.6 }`.
  - `SHRINK_K`: `{ bat: 150, bowl: 120, mat: 6 }` pseudo-sample constants.
  - `DEMAND`: Market scarcity scores (0–100) per specialty `Tag`.
- **Helper Functions**:
  - `fin(x, d)`: Finite-number guard returning fallback `d` if `x` is non-numeric or non-finite.
  - `scale(x, lo, hi)`: Linearly normalizes `x` into `[0, 100]`; supports inverted bounds (`hi < lo`) for lower-is-better stats like bowling economy.
  - `shrink(s, n, k)`: Empirical-Bayes pull toward neutral `50` via $w \cdot s + (1 - w) \cdot 50$ where $w = \frac{n}{n + k}$.
  - `tierOf(s)`: Maps numeric scores to `"Elite / High Value"`, `"Solid / Fair"`, `"Below Par / Overvalued"`, or `"N/A"`.
- **`categoryScores(p)`**:
  - Computes 0–100 sub-scores per category. Zero-ball batting or bowling samples return `null` rather than `0`.
  - Deliberately excludes `p.price` from `market` so worth-vs-price comparisons are non-circular.
- **`evaluate(p, custom?)`**:
  - Computes a weighted mean over **applicable** (non-`null`, positive-weight) categories; falls back to `ROLE_WEIGHTS[p.role]` or `50` if custom weights zero out all applicable categories.
  - Calculates `worth = 0.3 + (composite / 100)^2.6 × 24`.
  - Computes `confidence = min(1, (batBalls + bowlBalls) / 300)` and uncertainty band `[min, max]` using `half = worth * (0.12 + 0.18 * (1 - confidence))`.
  - Computes `delta = worth - price`, `deltaPct = delta / price`, `efficiency = worth / price`, and classifies `verdict` (`"Breakout Candidate"`, `"Steal / Undervalued"`, `"Overpaid / Hype Tax"`, `"Fairly Priced"`, or `"Unpriced"`).

### `src/lib/importer.ts`
- `TEMPLATE_CSV`: Header + 2 example rows (Batter and unpriced Bowler) matching all supported columns (`name` and `role` required; all others optional).
- `splitCsv(text)`: Minimal RFC-4180 parser handling UTF-8 BOM (`\uFEFF`), CRLF/LF newlines, quoted commas, and escaped quotes (`""`).
- `toPlayer(rec)`: Validates `name`, maps flexible `role` aliases (`batsman`, `ar`, `wk`, etc.) via `ROLE_ALIAS`, defaults missing `tag` via `DEFAULT_TAG`, bounds-checks every numeric field via `num(key, default, min, max)`, and assigns a slugged `u-<name>` ID.
- `parseImport(text, filename)`: Accepts either CSV or JSON (top-level array, `{ players: [...] }`, or single object), caps at `MAX_ROWS = 200`, and collects per-row validation messages in `errors` without discarding valid rows.

### Unit Tests (`valuation.test.ts` & `importer.test.ts`)
- `src/lib/valuation.test.ts` (12 tests): Verifies `tierOf` boundaries, `scale` clamping/inversion, `shrink` prior behavior, `null` bowling for pure batters, low-sample shrinkage, `Unpriced` handling for `null`/`0`/`NaN` prices, zeroed/NaN inputs staying finite, zero-weight fallback, verdict classification, range brackets, and full `PLAYERS` seed evaluation.
- `src/lib/importer.test.ts` (6 tests): Verifies `TEMPLATE_CSV` round-trip, minimal `name,role` parsing, partial-row error reporting, quoted CSV/CRLF/BOM splitting, JSON arrays/`{ players }` objects, and empty/malformed input errors.

---

## 7. Frontend UI Modules (`src/components/`)

### `src/components/ui.tsx`
Shared UI primitives and formatting utilities:
- Currency & metric formatters: `cr` (`₹12.5 Cr`), `sg` (`+₹7.5 Cr` / `−₹11.3 Cr`), `pc` (`+167%`), `tc` (tier text color), `barColor` (tier progress bar color).
- Lookup maps: `VERDICT_STYLE` (pill classes, dot classes, and hex colors for charts) and `TEAM_COLOR` (distinct tint badges for `MI`, `CSK`, `RCB`, `KKR`, `SRH`, `GT`, `LSG`, `PBKS`, `RR`, `DC`).
- Shared card/input/select Tailwind class constants (`cardCls`, `inputCls`, `selectCls`).
- Components: `TeamBadge`, `VerdictBadge`, `playerEvidence(p)` (builds human-readable stat summaries per category), and lightweight inline SVG icons (`SearchIcon`, `UploadIcon`, `DownloadIcon`, `CloseIcon`, `InfoIcon`, `SlidersIcon`, `SparklesIcon`).

### `src/components/WeightStudio.tsx`
- **`WeightSliders({ weights, onChange })`**: Renders a responsive grid (`sm:grid-cols-2 lg:grid-cols-5`) of equal-height slider cards. Single-line truncated labels keep all slider tracks aligned horizontally on desktop, while displaying both the raw weight (`0–100`) and normalized share (`%`).
- **`WeightStudio({ gw, setGw })`**: Wraps `WeightSliders` with 4 one-click presets (`Role-Aware`, `Power Batting`, `Bowling Attack`, `Moneyball & Trend`). Uses `weightsMatch` to highlight the active preset and shows a conditional `Reset` button whenever custom slider edits diverge from presets.

### `src/components/ValueMapChart.tsx`
- **`ValueMapChart({ rows, onSelect })`**: Filters `rows` to priced players and renders a Recharts `ScatterChart` inside `ResponsiveContainer` (`minWidth={0}`).
  - Plots `price` on X-axis vs. `worth` on Y-axis across a dynamically rounded square domain `[0, maxAxis]`.
  - Draws a dashed diagonal `ReferenceLine` ($y = x$) representing fair value.
  - Colors each dot via `VERDICT_STYLE[verdict].hex`, displays a custom dark tooltip (`CustomTooltip`), and triggers `onSelect(player)` on dot click to open `PlayerDrawer`.

### `src/components/PlayerDrawer.tsx`
- **`PlayerDrawer({ p, gw, shortlisted, onToggleShortlist, onClose })`**: Slide-over right-hand `aside` dialog (`aria-modal="true"`).
  - Closes on `Escape` keydown, backdrop click, or `CloseIcon` button.
  - Header shows player name, `TeamBadge`, `VerdictBadge`, metadata line, and a live `+ Add to Compare` / `✓ Shortlisted` toggle button.
  - Displays 3 valuation cards (**Fair worth** + uncertainty band, **Auction price** + efficiency, **Value delta** with semantic emerald/rose coloring) and a **Sample confidence** progress bar.
  - Renders two Recharts visualizations: a 5-axis `RadarChart` (Skill Radar) and a `LineChart` (2024–2026 Impact Trend).
  - Lists all 5 categories with progress bars and `playerEvidence` breakdowns, followed by an embedded **What-If Weight Simulator** (`lw` local state + `Reset to {role} default` button).

### `src/components/CompareView.tsx`
- **`CompareView({ rows, ids, toggle, setIds, onInspect })`**: Mock auction war room using `PURSE = 120` (₹120 Cr).
  - **`autoFillBestXI()`**: Greedily selects up to 11 players sorted by highest value surplus (`delta`), enforcing the ₹120 Cr purse cap and max 4 overseas players.
  - **Purse & Squad Cards**: Tracks Purse Spent, Purse Remaining (turns rose if negative), Squad count (`X/11`) & Overseas slots (`X/4 OS`), Combined Fair Worth + Net Surplus (`whitespace-nowrap`), and a dynamic utilization progress bar.
  - **Inline Shortlist Controls**: Displays role counts, an inline `+ Add Player` dropdown for adding players directly inside the tab, `Clear Shortlist`, and interactive player pills (click name to inspect, click `×` to remove).
  - **Head-to-Head Table**: Compares up to 4 shortlisted players side-by-side across all 5 categories (marking the highest score per category with a `Best` pill), composite score, fair worth, auction price, worth per ₹1 Cr paid, and live `VerdictBadge`.

### `src/components/MethodModal.tsx`
- **`MethodModal({ onClose })`**: Centered modal (`Escape` key, backdrop click, and `Got it` close button) presenting the 5-step valuation pipeline (`STEPS`) populated directly from exported constants (`SHRINK_K`, `TIERS`, `WORTH`, `VERDICT_BAND`) so documentation stays in sync with `valuation.ts`.

### `src/components/Dashboard.tsx`
The root client orchestrator (`"use client"`):
- **State**:
  - Navigation & overlays: `tab` (`"board" | "map" | "compare"`), `open` (selected `Player | null`), `method` (methodology modal boolean).
  - Filters & sorting: `q` (search text), `team`, `role`, `nat`, `ver`, `sort` (`"deltaPct" | "delta" | "worth" | "price" | "score"`), `sortDir` (`"desc" | "asc"`).
  - Valuation & shortlist: `gw` (global `Weights | null`), `ids` (shortlisted player IDs), `custom` (uploaded `Player[]`), and `notice` (dismissible status banner).
- **Memoized Derivations**:
  - `all`: Combines `PLAYERS` + `custom`.
  - `rows`: Runs `evaluate(p, gw)` for every player whenever `all` or `gw` changes.
  - `list`: Applies search (`name`, `team`, `tag`), dropdown filters, and column sorting.
  - KPI aggregates: `best` (max surplus), `worst` (min delta), `top` (highest fair worth), and `eff` (mean worth/price efficiency).
- **Interactive Flows**:
  - **KPI Cards**: Clicking *Biggest Bargain*, *Most Overvalued*, or *Top Fair Worth* opens that player's `PlayerDrawer`.
  - **Search & Import Bar**: Typing live-filters the leaderboard and dismisses stale notices; `Quick Inspect` (or `Enter`) opens the exact/top match or focuses the empty input with a helpful banner; `Upload CSV / JSON` invokes `parseImport` and auto-opens the first imported player; `CSV Template` downloads `TEMPLATE_CSV`; `Clear Uploaded` removes custom rows.
  - **Leaderboard Table**: Clickable sortable column headers (`handleSortCol`), shortlist checkboxes (`stopPropagation` prevents row click from opening the drawer), team/uploaded/verdict badges, and empty-state reset actions.

---

## 8. Extending with Real Data

To replace the illustrative seed data with real IPL/Cricsheet and auction datasets without modifying the valuation engine or UI components:
1. Keep the `Player` interface contract in `src/data/players.ts`.
2. Replace or populate the `PLAYERS` export via a loader module (e.g., reading aggregated ball-by-ball CSV/JSON for `bat`, `bowl`, `cl`, and joining auction prices for `price` and `base`, leaving unsold players as `price: null`).
3. Alternatively, export or upload real player records matching `TEMPLATE_CSV` directly through the **Upload CSV / JSON** button in the dashboard.
