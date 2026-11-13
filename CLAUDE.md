# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

This is two independent apps in one repo: `server/` (Express API) and `client/` (Vite + React SPA). Run both concurrently during development.

**Server** (from `server/`):
- `npm run dev` — start with `node --watch` (auto-restarts on file change)
- `npm start` — start without watch
- `npm test` — run the full suite (`node --test`)
- `node --test test/calc.test.js` — run a single test file
- Requires `server/.env` (copy from `server/.env.example`) with `FINNHUB_API_KEY` — sign up free at finnhub.io. `PORT` defaults to 4000.

**Client** (from `client/`):
- `npm run dev` — Vite dev server on :5173, proxies `/api/*` to `http://localhost:4000` (see `vite.config.js`)
- `npm run build` — production build
- `npm run lint` — oxlint

**Docker** (alternative to running both natively): `docker compose up --build`
from the repo root — dev-mode containers (`server/Dockerfile`,
`client/Dockerfile`) with source bind-mounted, so hot-reload still works,
no rebuild needed for code changes. Requires `server/.env` to exist first.
`vite.config.js`'s proxy target is overridable via `VITE_PROXY_TARGET`
(set to `http://server:4000` in `docker-compose.yml`) since `localhost:4000`
inside the client container would refer to itself, not the server
container — defaults to `http://localhost:4000` unchanged for native dev.

## Architecture

### Two data sources, deliberately layered

Finnhub's free tier only covers **US-listed quotes, general market news, company news, and company profiles** — everything else (EU/Asia/FX/futures/crypto/ETF quotes, history/candles, symbol search) returns 403s or empty on that tier. `server/src/yahoo.js` wraps Yahoo Finance's public, unauthenticated endpoints (the `/v8/finance/chart` endpoint doubles as both quote and history source, plus `/v1/finance/search`) and is the primary source for nearly everything; Finnhub is used opportunistically where it works and Yahoo is the fallback everywhere, including for US news when Finnhub's `general` category comes back empty (a plan restriction discovered during development, not a bug — `routes/news.js` `buildUsNews()` handles it).

Both Finnhub and Yahoo return messy names (padded/truncated `shortName`/`longName`, futures names baking in the contract month like "E-Mini S&P 500 Sep 26", crypto names suffixed "... USD"). `yahoo.js` has a `FRIENDLY_NAMES` override map plus `cleanName()`/`displayName()` to normalize this at the single source point (`getQuote`), so every consumer gets clean names without each page re-deriving them. Note `name` (display) and `searchName` (used only for Wikipedia/news search matching) are intentionally different fields — a cleaned short name searches far better against Wikipedia/Yahoo's news index than a verbose legal name or a friendly override does.

### Regions and asset-class "categories" are the same backend concept

`server/src/watchlists.js` (`DEFAULT_WATCHLISTS`) and `server/src/store.js` treat `us`/`eu`/`asia` (geographic) and `fx`/`rates`/`futures`/`crypto`/`etf` (asset classes) identically — all are just named buckets of Yahoo symbols. `routes/movers.js`, `routes/news.js`, and `routes/watchlist.js` are fully generic over the region key; adding a new region/category is just adding a key to `DEFAULT_WATCHLISTS`. The frontend mirrors this split in `client/src/regions.js` as `GEO_REGIONS` vs `MARKET_CATEGORIES` (combined into `REGIONS`) — geographic regions get a benchmark-index ticker (`MarketTicker mode="indexes"`) and dedicated `/index/:key` pages; asset-class categories have no "index" concept, so their ticker shows the category's own top symbols directly (`mode="watchlist"`).

**Persistence gotcha:** `store.js` persists to `server/data/watchlists.json` on first load, then on every subsequent boot it only backfills region **keys** that are entirely missing from the persisted file — it does *not* merge new symbols into an *existing* region's array (that would silently overwrite user edits, e.g. a trimmed EU list). Expanding an existing region's default list requires also POSTing the new symbols through the running API (`POST /api/watchlist`) to reach already-persisted installs.

### Three distinct "list" concepts (renamed multiple times — watch for stale naming in code)

- **Tracked List** (`routes/watchlist.js` + `store.js`, region/category-scoped) — the curated symbol set that powers Movers/Losers/Active rankings for a given region; editable via `WatchlistManager`. Was called "Watchlist" then "Universe" before landing on "Tracked List" — internal variable/prop names like `universeRows` or `loadUniverse` may still reflect earlier names.
- **Watchlist** (`routes/favorites.js` + `favorites-store.js`, flat/region-agnostic) — the user's personal starred-symbol list, any region or asset class mixed together. Frontend: `PersonalWatchlist.jsx`.
- **Portfolio** (`routes/positions.js` + `transactions-store.js`) — a buy/sell transaction ledger (`TransactionsTable`), reduced into one row per symbol via `calc.js` `computePositions()` using a running-average-cost method (a sell realizes gain/loss against the current average and leaves it unchanged for the remaining shares — no FIFO lot-matching). `transactions-store.js` one-time-migrates any pre-existing `positions.json` (the old shares+avgCost model) into synthetic "buy" transactions on first load. Route file is still named `positions*` from before the ledger rework.

All three (plus alerts) use the same tiny persistence pattern: `jsonFileStore.js` (`loadJson`/`saveJson`) backing an in-memory array, mutated and immediately persisted on every write. `loadJson` reads `server/data/<file>` first and, when it is missing (a fresh clone), the fictional demo file of the same name in `server/seed/`; saves always go to `server/data/` (git-ignored), so `seed/` never changes. `server/.env` holds each user's own Finnhub key and must never be committed (public repo). `store.js` predates that helper and has its own inline version with the migration logic described above.

### Prices carry their native currency; the Portfolio aggregates into one base currency

`getQuote()` (`yahoo.js`) returns a `currency` field (ISO code — USD, EUR, GBP, CHF, JPY, ...) per symbol, since Tracked Lists/Watchlist/Portfolio routinely mix instruments from different exchanges. The client renders every price through `client/src/format.js` (`fmtPrice(value, currency)` / `currencySymbol(currency)`), which wraps `Intl.NumberFormat` to print the proper symbol ($, €, £, ...) rather than a bare number or a currency-code suffix — this is the single formatting point every table/page uses instead of each rolling its own.

Because positions can span multiple currencies, `server/src/fx.js` (`getFxRate(currency, target)`) converts 1 unit of a position's native currency into a single portfolio base currency (`PORTFOLIO_BASE_CURRENCY` in `routes/positions.js`, currently **EUR**) via Yahoo FX pairs, so portfolio totals are a meaningful sum rather than adding raw numbers across currencies. Each enriched position carries both its native-currency fields (`costTotal`, `marketValue`, `gainLoss`) and their base-currency equivalents (`costTotalBase`, `marketValueBase`, `gainLossBase`, `realizedGainLossBase`); `summary.hasUnconvertible` flags when a currency pair couldn't be resolved (`fxRate: null`) so totals are known to be understated rather than silently wrong. `AllocationBar.jsx` deliberately weights by `marketValueBase`, not native `marketValue`, for the same reason.

### Indexes are hand-curated, not derived

`server/src/indexes.js` (`INDEXES`) statically defines 18 benchmarks (symbol, region, description, constituent `components` list) — no free API exposes real index membership. Every non-Dow index carries a `componentsNote` disclosing that its list is a partial/representative subset (the Dow's 30 components are the complete real membership, so it's the one index with no note needed). Russell 2000's note goes further and flags the *constituent list itself* as approximate, not just incomplete — its small-cap components are illustrative best-effort names rather than verified current membership, since (unlike this app's mega-cap-heavy indexes) no free source exposes real small-cap index composition. `/index/:key` shows a weighted components table: Dow is genuinely price-weighted (`calc.js priceWeights`); other indexes approximate market-cap weighting via Finnhub profile data where available (US constituents only) and fall back to price-weighting otherwise (`attachWeights` in `routes/indexes.js`), always flagging which basis was used.

Any `^`-prefixed symbol that has a curated index page should route to `/index/:key` (has the components table), not the generic `/asset/:symbol` page. `client/src/hooks/useIndexSymbolMap.js` provides `assetLink(symbol, map)` for this and is used everywhere a symbol is linked (movers tables, watchlist chips, search, portfolio/alerts tables). `AssetPage.jsx` also has a `<Navigate>` redirect as a safety net for any entry point that lands on the generic page anyway (bookmarks, external links).

### News is a three-layer merge, not a single source

`server/src/rss.js` adds a third, keyless news layer on top of Finnhub/Yahoo: fixed RSS feeds (`FEEDS` map, general pool plus category-specific outlets — Cointelegraph/Decrypt for crypto, FXStreet for fx/rates, OilPrice for futures, ETF Trends for etf, plus region-native outlets for eu — Guardian/BBC Business/FT — and asia — SCMP/Channel News Asia, added after the trading-agent skill's sentiment phase found EU/Asia symbol news was thin and US-skewed without them) for region-level news, and `getGoogleNews()` (Google News' keyless RSS search) for per-symbol news in `routes/symbol.js`. All three sources are queried with `Promise.allSettled` and merged/deduped by `id`/`url` — a dead or reshaped feed is dropped silently rather than breaking the response, since these are undocumented endpoints publishers serve for their own site widgets, not a published API (every feed URL was live-verified before being added, not assumed from documentation). Lower-frequency outlets (BBC, Guardian, FT, SCMP, CNA) routinely lose the recency-sort competition against high-volume wire services (MarketWatch, CNBC, Investing.com) within a region's top-40 cutoff — being in the pool doesn't guarantee visible representation in every response, but they are genuinely fetched and available for the source filter.

`routes/news.js` also supports `region=all`, which fans out `Promise.allSettled` across every other region's own `fetchRegionNews()` call (each independently cached under `news:${region}`) and merges the results — so requesting "All" reuses whatever's already warm rather than doing its own separate fetch pass.

On the frontend, `useSourceFilter(articles)` (`client/src/hooks/useSourceFilter.js`) is the shared pattern everywhere `NewsFeed` is rendered (News/Asset/Markets/Index-detail/Home pages) — it returns `{ sources, setSources, filtered }` and pairs with the `SourceFilter` multi-select dropdown component. Selection intentionally does **not** reset on region/symbol change (most publishers appear across multiple regions); a stale selection just filters to an empty list rather than being silently cleared.

### Wikipedia descriptions need a relevance filter

`server/src/wikipedia.js` fills the "company/fund description" gap neither Finnhub nor Yahoo's free tiers expose. It tries an exact title match first, then falls back to Wikipedia's search API for near-misses (common for ETF long-form names). The fallback has a relevance guard (`isRelevantMatch`, word-overlap after stripping generic finance boilerplate) — without it, a generic-word-only search match can surface a completely unrelated page (this happened during development: an ETF's fallback showed an unrelated businessman's biography because his bio happened to mention the same sector).

### Components are grouped by feature area, not flat

`client/src/components/` is split into `shared/` (cross-cutting UI with no domain logic — `SymbolPicker`, `GlobalSearch`, `StaleIndicator`, `Footer`, `ConfirmProvider`, `Tooltip`), `markets/` (`MoversTable`, `MarketTicker`, `WatchlistManager`, `PersonalWatchlist`, `RegionToggle`), `portfolio/` (`PortfolioTable`, `TransactionsTable`, `AllocationBar`), `asset/` (`PriceChart`, `AssetActions`, `EarningsHistory`, `EarningsCalendar`), `alerts/` (`AlertsTable`), and `news/` (`NewsFeed`, `SourceFilter`). Components that reference each other across folders (e.g. `MoversTable`/`WatchlistManager` using `useConfirm` from `shared/ConfirmProvider`) import across the folder boundary explicitly (`../shared/ConfirmProvider`) rather than re-exporting through a barrel file.

### "Market Sentiment" is derived market breadth, not a real sentiment score

The Home page's Market Sentiment tile (`HomePage.jsx` `marketBreadth()`) has no dedicated sentiment API or key — Finnhub's actual news-sentiment endpoint is paid-tier only, which would break the "everything works on the free key" premise. Instead it counts up-vs-down `changePercent` across each region's own `/api/movers` `.all` list (the same Tracked List data already used by movers/tickers) and buckets the up-share into Bullish (≥55%)/Bearish (≤45%)/Neutral. It's deliberately per-region (US/EU/Asia each get their own tile) rather than blended into one number, since those markets trade on different hours and a single combined reading would just reflect whichever market happens to be open.

### Frontend data-fetching convention

`client/src/hooks/usePolling.js` (`usePolling(fetcher, intervalMs, deps)`) is the standard way pages fetch and auto-refresh data — it tracks `loading` (true only until first load, so refreshes don't re-flash skeletons), `error`, `lastUpdated` (feeds `StaleIndicator`), and exposes `reload()`. Nearly every page uses it instead of ad-hoc `useEffect` + `fetch`. `useLocalStorageState` persists UI selections (selected tab, selected region/market) across reloads.

`MoversTable.jsx` is the single reusable table for any symbol+quote list (Tracked List, Movers/Losers/Active, index components, personal Watchlist, Markets page) — `showName`/`showWeight`/`onRemove` props toggle its columns rather than separate components existing per use case.

### Trading agent (Claude Code skills, not app code)

`.claude/skills/trading-agent*/` is a five-phase stock/ETF screening
pipeline invoked as `/trading-agent <SYMBOL|region|--all>` — it lives
entirely in Claude Code skills, not in `server/` or `client/`, since it's
an analysis workflow Claude executes (reading this app's own API plus
WebSearch enrichment), not a page the SPA renders. Phases: **gather**
(`trading-agent-gather`, this app's own API only) → **technical**
(`trading-agent-technical`, momentum/trend/RSI/volatility) → **fundamental**
(`trading-agent-fundamental`, earnings surprise + WebSearch-sourced PEG
valuation, DCF fair value, analyst consensus, financial health, insider
activity) → **sentiment** (`trading-agent-sentiment`, news tone lexicon +
regional market breadth + WebSearch context) → **rank**
(`trading-agent-rank`, composite score, Buy/Hold/Sell signal, confidence,
self-review). `trading-agent/references/metrics.md` is the single source
of truth for the scoring formula, weights, and thresholds — every phase
skill points to it instead of restating the rubric, and
`trading-agent/scripts/{indicators.mjs,scoring.mjs}` implement it in code
so scores are reproducible rather than left to per-run LLM arithmetic.

This pipeline inherits the same free-tier data gaps documented elsewhere
in this file (EU/Asia earnings unavailable via Finnhub, no volume/intraday
data from `getHistory()`, no true SMA200) and is explicit about them in
its output rather than faking precision — see `metrics.md`'s "Data
limitations" section. Fundamental signals sourced via WebSearch (PEG, DCF,
analyst consensus, financial health, insider activity) are treated as
supplementary to this app's own verified data, not equal to it, mirroring
how `wikipedia.js` flags fallback matches as usable-but-approximate rather
than authoritative.

Single-symbol runs are saved by default as a report under
`reports/<SYMBOL>-<date>.md` (`trading-agent-rank`'s Step 4) — this is
the default action, not something to ask permission for, unless the user
says not to save one; by convention the first table always leads with
**Recommendation / Composite Score / Confidence** before any run
metadata, so the answer doesn't require scrolling past setup details to
find.

### Design tokens

`client/src/index.css` defines the full design language (Kraken-inspired: purple accent, IBM Plex Sans, 12px max radius, whisper shadows) as CSS custom properties (`--accent`, `--up`/`--down`, `--radius`/`--radius-sm`, `--shadow`, etc.) with a `prefers-color-scheme: dark` override block. `App.css` is largely component-specific rules written against those variables; a consolidated normalization block is appended at the very end of the file (after the last component rule) rather than edited in-place, so cascade order — not specificity — is what applies the shared radius/shadow/accent treatment across buttons, panels, and nav state without hunting down every hardcoded rule individually.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
