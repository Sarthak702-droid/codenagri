<a id="top"></a>

<div align="center">

<img src="./docs/assets/hero.svg" alt="CodeNagri — Your repo's Vastu and tech-park report" width="100%" />

<br />

<p>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19.3-09090B?style=flat-square&logo=react&logoColor=10B981&labelColor=111115" alt="React 19.3" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-7.1-09090B?style=flat-square&logo=typescript&logoColor=F59E0B&labelColor=111115" alt="TypeScript 7.1" /></a>
  <a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-8.4-09090B?style=flat-square&logo=vite&logoColor=10B981&labelColor=111115" alt="Vite 8.4" /></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4.3-09090B?style=flat-square&logo=tailwindcss&logoColor=10B981&labelColor=111115" alt="Tailwind CSS 4.3" /></a>
  <img src="https://img.shields.io/badge/Backend-Zero-10B981?style=flat-square&labelColor=111115" alt="Zero Backend" />
  <a href="https://github.com/Sarthak702-droid/codenagri"><img src="https://img.shields.io/github/stars/Sarthak702-droid/codenagri?style=flat-square&color=F59E0B&labelColor=111115" alt="GitHub Stars" /></a>
</p>

<p>
  <a href="#features">Features</a> &nbsp;·&nbsp;
  <a href="#zoning-index">Zoning</a> &nbsp;·&nbsp;
  <a href="#vastu-scoring">Vastu Scoring</a> &nbsp;·&nbsp;
  <a href="#pipeline--architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#keyboard-shortcuts">Shortcuts</a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick Start</a> &nbsp;·&nbsp;
  <a href="#project-structure">Structure</a>
</p>

</div>

<p align="center">
  Paste any public GitHub repository to survey file bloat, map folder nesting depth, and generate a deterministic <strong>Vastu Score (0–100)</strong> with Bengaluru-flavored architecture roasts and a shareable <strong>2× PNG report card</strong>. Zero login, zero API keys, zero backend.
</p>

<img src="./docs/assets/divider.svg" alt="" width="100%" />

## Features

| Workspace | What It Does | Powered By |
| :--- | :--- | :--- |
| **Tech-Park Plot Map** | Switch between **Grouped Treemap**, **Flat Plots**, and radial **Sunburst** views. Click any directory to drill down with live breadcrumbs, or spotlight a single zone across the entire app. | `@nivo/treemap`, `@nivo/sunburst` |
| **Vastu Score & Roast** | Animated circular SVG gauge and rolling numeric counters computing deterministic hygiene deductions (`0–100`), plus a toggleable **Roast My Architecture** panel (`R`). | `framer-motion`, `@number-flow/react` |
| **Analytics Workspace** | Proportional campus zone bar, **Folder Depth Distribution** histogram (`d0 → d14`), and clickable **Top 10 Silk Board Offenders** horizontal bar chart. | `@nivo/bar` |
| **Virtualized File Explorer** | Browse, filter by path/extension, and sort thousands of monorepo files at 60 fps with one-click copy and GitHub blob links. | `@tanstack/react-virtual` |
| **File Inspector Drawer** | Smooth bottom sheet showing file size share, ratio vs. repo average, `0 → 40+ KB` threshold meter, folder breadcrumbs, and an actionable **Vastu Prescription**. | `vaul`, `sonner` |
| **Command Palette (`⌘K`)** | Substring-search repository files, switch views, trigger presets, revisit recent audits, reveal the roast, or copy deep links without touching the mouse. | `cmdk` |
| **Shareable Report Card** | Export a crisp studio-styled **2× PNG** audit snapshot with confetti celebration, or share direct `?repo=owner/repo` deep links. | `html-to-image`, `canvas-confetti` |

<img src="./docs/assets/divider.svg" alt="" width="100%" />

## Zoning Index

<div align="center">
  <img src="./docs/assets/zones-preview.svg" alt="CodeNagri Vastu Score ring gauge and four-zone classification index" width="100%" />
</div>

<br />

Every eligible source file is deterministically mapped to one of four tech-park zones in [`codenagri/src/lib/zones.ts`](./codenagri/src/lib/zones.ts).

> [!NOTE]
> **Depth takes precedence over size.** Any file nested **5 or more directories deep** is classified as a **Lost `/utils` Bunker** regardless of its byte size — though files over `20 KB` inside deep bunkers still count toward the bloated-file penalty in the Vastu Score.

| # | Zone | Color | Rule | What It Signals |
| :---: | :--- | :---: | :---: | :--- |
| `01` | **Koramangala Startup Loft** | `#10B981` | `< 5 KB` | Crisp, focused modules that stay effortless to scan and review. |
| `02` | **Whitefield Corporate Block** | `#F59E0B` | `5–20 KB` | Mid-sized modules carrying real logic before silent bloat creeps in. |
| `03` | **Silk Board Traffic Jam Zone** | `#EF4444` | `> 20 KB` | Heavyweight files that slow code review and invite merge conflicts. |
| `04` | **Lost `/utils` Bunker** | `#52525B` | `Depth ≥ 5` | Deeply buried modules tucked behind redundant wrapper folders. |

<img src="./docs/assets/divider.svg" alt="" width="100%" />

## Vastu Scoring

Every repository starts at **100** and loses points from deterministic penalties computed in [`codenagri/src/lib/vastu.ts`](./codenagri/src/lib/vastu.ts). Scores are clamped to `[0, 100]` and assigned one of three verdicts:

| Score Range | Verdict | Tone | Celebration |
| :---: | :--- | :---: | :--- |
| `80 – 100` | **Vastu Compliant** | Emerald `#10B981` | Confetti burst + success toast |
| `50 – 79` | **Needs Feng Shui** | Gold `#F59E0B` | — |
| `0 – 49` | **Pure Silk Board Chaos** | Crimson `#EF4444` | — |

<details>
<summary><strong>Inspect Exact Deduction Formulas</strong></summary>

<br />

| Penalty | Max Loss | Formula | Trigger Condition |
| :--- | :---: | :--- | :--- |
| **Bloated Average** | `-25` | `min(25, round((avgSizeKb - 4) * 2.2))` | Average file size `> 4 KB` |
| **Silk Board Files** | `-28` | `min(28, round(bloatedRatio * 80 + min(10, bloatedCount * 0.4)))` | Any file `> 20 KB` (regardless of depth) |
| **Deep Bunkers** | `-20` | `min(20, round((maxDepth - 4) * 3.5))` | Maximum folder depth `> 4` |
| **Missing README** | `-12` | Fixed `-12` | No root `README(.md\|.mdx\|.rst\|.txt\|.adoc)?` |
| **Heavy Lockfiles** | `-9` | `-5` if `≥ 100 KB`, `-9` if `≥ 500 KB` | Combined lockfile size `≥ 100 KB` |
| **Giant Configs** | `-6` | `min(6, giantConfigs.length * 3)` | Config files (`package.json`, `tsconfig*`, `*.config.*`, etc.) `> 20 KB` |

```text
score = clamp(0, 100, 100 - (avgPenalty + bloatedPenalty + depthPenalty + readmePenalty + lockfilePenalty + configPenalty))
```

</details>

<details>
<summary><strong>Preview Sample Architecture Roasts</strong></summary>

<br />

Roasts are generated deterministically from your repo's actual metrics (`buildRoasts()` in [`codenagri/src/lib/vastu.ts`](./codenagri/src/lib/vastu.ts)) and capped at 4 lines:

- **Deep Nesting (`depth ≥ 5`)**: *"Your deepest file lives at depth 10 (`compiler/.../conditional-call-chain.expect.md`) — even Swiggy delivery guys refuse to climb that far into `/utils`."*
- **Bloated Files (`> 20 KB`)**: *"firebug-lite-debug.js is 938 KB and you have 20 bloated files (> 20 KB). That's not a module, that's a Whitefield monolith waiting for a chai break."*
- **Heavy Lockfiles (`≥ 100 KB`)**: *"package-lock.json alone weighs 540 KB — installing deps here takes longer than crossing ORR on a rainy Friday."*
- **Missing README**: *"Zero README at the root. Peak 'works on my laptop, ping the senior dev on Slack' energy — new joiners are basically doing archaeology."*
- **Clean Repo (`score ≥ 80`)**: *"Even your biggest file stays lean. This repo moves smoother than Namma Metro on a Sunday morning."*

</details>

<img src="./docs/assets/divider.svg" alt="" width="100%" />

## Pipeline & Architecture

<div align="center">
  <img src="./docs/assets/pipeline.svg" alt="CodeNagri five-step client-side analysis pipeline" width="100%" />
</div>

<br />

CodeNagri runs **100% in the browser**. Heavy report views, charts, drawers, and the command palette are lazy-loaded via `React.lazy` and quietly prefetched during idle time so the initial landing page stays fast and minimal.

```mermaid
flowchart LR
    U["User Input / ?repo= URL"] --> APP["App.tsx"]
    APP --> GH["lib/github.ts (REST + Cache)"]
    GH -->|Parallel fetch for presets| API["api.github.com"]
    GH -->|30m TTL / 1.5 MB cap| SS["sessionStorage"]
    GH --> ZN["lib/zones.ts (Classifier)"]
    ZN --> VS["lib/vastu.ts (Score & Roasts)"]
    VS --> HIST["lib/history.ts (localStorage, max 6)"]
    VS --> UI["Lazy Workspace Modules"]
    UI --> MAP["TechParkMap (Treemap / Sunburst)"]
    UI --> AN["AnalyticsPanel (Histogram / Offenders)"]
    UI --> EX["FileExplorer (Virtualized Table)"]
    UI --> RC["ReportCard (2x PNG Export)"]
    UI --> DR["FileInspectorDrawer (vaul)"]
    UI --> CP["CommandPalette (cmdk)"]
```

<details>
<summary><strong>Input Parsing, Filtering & Caching Rules</strong></summary>

<br />

- **Accepted inputs**: `owner/repo`, `owner/repo.git`, `github.com/owner/repo`, full `https://github.com/owner/repo` URLs, and deep links with `/tree/` or `/blob/` paths.
- **Parallel preset hints** (avoids sequential redirects and branch lookups):
  - `facebook/react` → `react/react` (`main`)
  - `vercel/next.js` → `vercel/next.js` (`canary`)
  - `lodash/lodash` → `lodash/lodash` (`main`)
- **Tracked lockfiles**: `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `bun.lockb`, `bun.lock`, `cargo.lock`, `poetry.lock`, `gemfile.lock`, `composer.lock`, `go.sum`, `pipfile.lock`, `podfile.lock`.
- **Excluded assets & binaries**: minified bundles (`.min.js`, `.min.css`), images, fonts, media, archives, compiled binaries, PDFs, SQLite files, `.map`, and `.snap` snapshots.
- **Rendering & network guardrails**: top **250** leaves rendered per scoped Treemap/Sunburst folder view, **25s** request timeout, and `AbortController` cancellation on rapid re-queries.
- **Browser persistence**:
  - Analysis cache: `sessionStorage` prefix `codenagri.analysis.v1:` (`30 min` TTL, `~1.5 MB` cap).
  - Recent audits: `localStorage` key `codenagri.recentAudits.v1` (up to `6` entries).

</details>

> [!WARNING]
> **GitHub API Rate Limit**: Because CodeNagri uses the unauthenticated public GitHub REST API, GitHub enforces **60 requests/hour per IP**. Cached repositories reopen instantly with zero quota spent, and private repositories are not accessible.

<img src="./docs/assets/divider.svg" alt="" width="100%" />

## Keyboard Shortcuts

<details open>
<summary><strong>Global Navigation & Productivity Bindings</strong></summary>

<br />

| Shortcut | Action | Context |
| :---: | :--- | :--- |
| `⌘K` / `Ctrl+K` | Open / toggle the Command Palette | Anywhere |
| `1` | Switch to **Tech-Park Map** (`Treemap` / `Sunburst`) | Report view |
| `2` | Switch to **Analytics** (`Depth Histogram` / `Top 10`) | Report view |
| `3` | Switch to **File Explorer** (virtualized table) | Report view |
| `R` | Toggle **Roast My Architecture** panel | Report view |
| `Esc` | Clear active zone spotlight (or close active overlay) | Report view / overlays |

</details>

<img src="./docs/assets/divider.svg" alt="" width="100%" />

## Quick Start

**Prerequisite:** Node.js `^20.19.0 || >=22.12.0` (required by Vite 8).

The Vite application lives inside the [`codenagri/`](./codenagri) directory.

```bash
# 1. Clone the repository
git clone https://github.com/Sarthak702-droid/codenagri.git
cd codenagri/codenagri

# 2. Install dependencies
npm install

# 3. Start the local dev server
npm run dev
```

> [!TIP]
> **Instant Deep Links**: Append `?repo=owner/repo` to the local or deployed URL (for example, `http://localhost:5173/?repo=facebook/react`) to launch straight into a repository audit.

### Available Scripts

Run inside `codenagri/`:

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) and build the production bundle to `dist/` |
| `npm run lint` | Run `oxlint` across the workspace |
| `npm run preview` | Preview the production build locally |

<img src="./docs/assets/divider.svg" alt="" width="100%" />

## Tech Stack

| Layer | Libraries |
| :--- | :--- |
| **Core** | React `19.3.1`, TypeScript `~7.1.2`, Vite `8.4.5` |
| **Styling** | Tailwind CSS `4.3.5` (`@tailwindcss/vite`), Inter + JetBrains Mono |
| **Visualizations** | `@nivo/treemap`, `@nivo/sunburst`, `@nivo/bar` (`^0.99.0`) |
| **Motion & Feedback** | `framer-motion` `^15.0.3`, `@number-flow/react` `^0.6.2`, `canvas-confetti`, `sonner` |
| **Interaction & Scale** | `@tanstack/react-virtual` `^3.15.4`, `cmdk` `^1.1.1`, `vaul` `^1.1.2`, `lucide-react` |
| **Export & Linting** | `html-to-image` `^2.2.5` (2× PNG), `oxlint` `^1.98.0` |

<img src="./docs/assets/divider.svg" alt="" width="100%" />

## Project Structure

```text
codenagri/
├── README.md                          # Product showcase & docs (you are here)
├── docs/assets/                       # Bespoke animated SVG assets (prefers-reduced-motion safe)
│   ├── hero.svg
│   ├── zones-preview.svg
│   ├── pipeline.svg
│   └── divider.svg
└── codenagri/                         # Vite + React + TypeScript application
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx                    # App shell, shortcuts, lazy chunks & orchestration
        ├── index.css                  # Theme tokens, glass surfaces & reduced-motion rules
        ├── types/repo.ts              # Shared TypeScript interfaces & zone/verdict types
        ├── lib/
        │   ├── github.ts              # URL parser, parallel REST fetcher, filters & cache
        │   ├── zones.ts               # Threshold classifier, formatters & prescriptions
        │   ├── vastu.ts               # Deterministic score engine & Bengaluru roasts
        │   ├── history.ts             # Recent audits persistence (localStorage)
        │   └── celebrate.ts           # Reduced-motion-safe confetti triggers
        └── components/
            ├── LandingShowcase.tsx    # Zoning index & asymmetric feature ledger
            ├── ProductPreviewFrame.tsx# Interactive framed preview with repo switcher
            ├── SearchBar.tsx          # Repo input & preset launchers
            ├── RadarLoader.tsx        # Stepped horizontal scan loader
            ├── VastuScorePanel.tsx    # Animated ring gauge, zone cards & roast drawer
            ├── TechParkMap.tsx        # Treemap/Sunburst with breadcrumbs & spotlighting
            ├── SunburstChart.tsx      # Lazy-loaded radial sunburst chart
            ├── AnalyticsPanel.tsx     # Zone bar, depth histogram & top 10 offenders
            ├── FileExplorer.tsx       # Virtualized sortable table
            ├── FileInspectorDrawer.tsx# Bottom-sheet inspector & size threshold bar
            ├── ReportCard.tsx         # Studio-printed 2x PNG export card
            ├── CommandPalette.tsx     # ⌘K substring search & quick actions
            ├── ErrorBanner.tsx        # Friendly API/rate-limit/network banners
            └── SpotlightCard.tsx      # Subtle hairline surface wrapper
```

<img src="./docs/assets/divider.svg" alt="" width="100%" />

## Roadmap & Contributions

Contributions, bug reports, and ideas are welcome via [Issues](https://github.com/Sarthak702-droid/codenagri/issues) and Pull Requests on [GitHub](https://github.com/Sarthak702-droid/codenagri).

- [ ] Optional GitHub personal access token input (stored client-side) to lift the `60 req/hr` rate limit
- [ ] Side-by-side repository comparison mode (Vastu vs. Vastu)
- [ ] Custom threshold presets for monorepos vs. micro-libraries
- [ ] Downloadable JSON/CSV audit export alongside 2× PNG cards

<br />

<div align="center">
  <sub>Built with architectural restraint for <strong>CodeNagri</strong> · Client-side only · Respects <code>prefers-reduced-motion</code></sub>
  <br /><br />
  <a href="#top"><sub>↑ Back to top</sub></a>
</div>
