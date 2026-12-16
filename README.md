# Market Dashboard

A personal market dashboard and portfolio tracker: live quotes, movers, news, benchmark indexes, ETFs, a personal watchlist, portfolio tracking with gain/loss, and price alerts with browser notifications — covering US, Europe, and Asia equities plus FX, rates, futures, crypto, and ETFs.

No paid data subscription required — it runs on Finnhub's free tier plus Yahoo Finance's public endpoints.

## Features

- **Home** — a dashboard: portfolio value/gain-loss, personal watchlist size, a per-region Market Sentiment widget (US/Europe/Asia market breadth), US/Europe/Asia index tickers, a watchlist preview, top news, and an upcoming-earnings calendar
- **Markets** — live ticker for 7 regions/asset classes (US, Europe, Asia, FX, Rates, Futures, Crypto, ETFs), each with its own Tracked List, Movers/Losers/Active rankings, and news
- **Indexes** — 18 major benchmarks (Dow, S&P 500, Nasdaq 100, Nasdaq Composite, NYSE Composite, Russell 2000, DAX, CAC 40, FTSE 100, Euro Stoxx 50, FTSE MIB, IBEX 35, Stoxx 600, Nikkei 225, Hang Seng, BSE Sensex, KOSPI, Taiwan Weighted) with weighted component tables
- **ETFs** — curated list across Broad Market, Sector, International, Commodity, Fixed Income, and European UCITS categories
- **Watchlist** — a flat, personal, region-agnostic list of starred symbols
- **Portfolio** — a buy/sell transaction ledger (add/edit/delete, average-cost method) reduced into live positions with gain/loss and allocation; holdings can span multiple currencies and are aggregated into a single portfolio base currency (EUR)
- **Alerts** — price-target alerts with browser notifications
- **News** — per region/category or aggregated across all of them ("All"), pulled from 19 sources (Finnhub, Yahoo Finance, Google News, CNBC, MarketWatch, Investing.com, Nasdaq, Seeking Alpha, CoinDesk, Cointelegraph, Decrypt, FXStreet, OilPrice, ETF Trends, plus region-native outlets for Europe — The Guardian, BBC Business, Financial Times — and Asia — South China Morning Post, Channel News Asia) and filterable by source from a multi-select dropdown on every page that shows news
- **Search** — global autocomplete across stocks, indexes, and ETFs; every asset page has a live chart, company/fund description, earnings history, and news
- Every price renders with its proper currency symbol ($, €, £, ...) rather than a bare number or currency-code suffix

## Trading agent (Claude Code skill)

A five-phase stock/ETF screening pipeline, available when working in this
repo with [Claude Code](https://claude.com/claude-code) — not a page in
the web app itself. Invoke it as `/trading-agent <SYMBOL>`,
`/trading-agent <region>` (e.g. `us`, `eu`, `etf`), or `/trading-agent --all`.

For each symbol it gathers price history, earnings, and news from this
app's own API, enriches with web-sourced valuation (PEG, DCF fair value),
analyst consensus, financial health, insider activity, and current
sentiment, then scores three dimensions (technical, fundamental,
sentiment) into a weighted composite with a Buy/Hold/Sell signal and a
confidence level. Batch runs (a region or `--all`) screen everyone
cheaply first, then re-run the web-enrichment steps on the top
candidates. It's a research/screening aid, not a trading bot — no orders
are placed and no position sizing is computed.

- Skills: `.claude/skills/trading-agent*/`
- Scoring rubric (weights, thresholds, formulas): `.claude/skills/trading-agent/references/metrics.md`
- Saved single-symbol reports: `reports/<SYMBOL>-<date>.md`

## Tech stack

- **Server**: Node.js, Express, no database (JSON file persistence)
- **Client**: React 19, Vite, React Router, Recharts
- **Data sources**: [Finnhub](https://finnhub.io) (US quotes, general/company news, company profiles), Yahoo Finance's public endpoints (global quotes, history, search, description fallback via Wikipedia), and a keyless RSS/Google News layer (CNBC, MarketWatch, Investing.com, Nasdaq, Seeking Alpha, plus category-specific outlets for crypto/FX/futures/ETFs) that supplements news coverage everywhere

## Getting started

### Prerequisites

- Node.js 24+ (the Dockerfiles use Node 24)
- Your own free Finnhub API key (see below). No key is included in this repo.

### Get a Finnhub API key

The server needs a [Finnhub](https://finnhub.io) API key for US quotes, news and company profiles.
Each user needs their own key. The free tier is enough.

1. Create a free account at [finnhub.io/register](https://finnhub.io/register).
2. After logging in, copy your API key from the [dashboard](https://finnhub.io/dashboard).
3. Put it in `server/.env` (created from `.env.example` in the setup below):

   ```
   FINNHUB_API_KEY=your_key_here
   PORT=4000
   ```

`server/.env` is git-ignored. Never commit it. Without a key the server still starts, but US
quotes, Finnhub news and company profiles come back empty or with errors. Yahoo Finance and the
RSS feeds need no key.

### Setup

```bash
# Server
cd server
npm install
cp .env.example .env   # then add your FINNHUB_API_KEY
npm run dev             # http://localhost:4000

# Client (separate terminal)
cd client
npm install
npm run dev              # http://localhost:5173
```

### Docker (alternative)

Requires `server/.env` to exist first (same as above). Runs both apps in
dev mode with source bind-mounted, so hot-reload works the same as native
`npm run dev` — no rebuild needed for code changes, only for `Dockerfile`
or dependency changes.

```bash
docker compose up --build   # http://localhost:4000 and http://localhost:5173
docker compose down          # stop
```

The client's Vite dev server proxies `/api/*` to the server, so open `http://localhost:5173`.

### Demo data

A fresh clone starts with a fictional demo portfolio (US and EU stocks plus an MSCI World ETF,
in USD and EUR, with one partial sell), a watchlist and two price alerts, so the pages are not
empty. The demo files live in [`server/seed/`](server/seed/) and are never changed: everything
you add, edit or delete in the app is saved to `server/data/`, which is git-ignored. To get
the demo back, delete `server/data/`.

### Tests

```bash
cd server
npm test
```

## Notable limitations

- Finnhub's free tier only covers US-listed quotes/news/profiles — everything else falls back to Yahoo's unauthenticated public endpoints, which are unofficial and could change without notice.
- The RSS/Google News feeds are undocumented endpoints publishers serve for their own site widgets, not a published API — a feed can go down or change shape without notice (handled gracefully: a dead feed is dropped, never breaks the response).
- Index/ETF component and category lists are hand-curated (no free API exposes real index membership); S&P 500, Nasdaq 100, Nasdaq Composite, and Stoxx 600 show a large-cap subset rather than every constituent. Russell 2000's component list goes a step further and is illustrative only, not verified current small-cap membership.
- The Home page's "Market Sentiment" is derived market breadth (share of each region's Tracked List trading up vs. down), not a news/social sentiment score — Finnhub's real sentiment endpoint is paid-tier only.
- Company/fund descriptions come from Wikipedia and aren't available for every symbol (particularly niche ETFs).

## Disclaimer

This is a personal research tool, not investment advice. Market data comes from free and
unofficial sources and can be delayed, incomplete or wrong. The trading agent's signals are
screening aids only.

## License

Created by **Ionut Man** ([github.com/iman88](https://github.com/iman88)).

Open to use under the [Apache License 2.0](LICENSE): use it, change it, build on it, including
commercially. If you redistribute it or something based on it, keep the [`NOTICE`](NOTICE) file,
which credits the author:

> Based on market-dashboard by Ionut Man (https://github.com/iman88)

## 🔄 Maintenance & planned updates

> Versions are pinned or locked, so nothing changes by itself: npm dependencies by `package-lock.json` (the images
> install with `npm ci`), the Docker base image by its digest. Pinned versions age. The table
> says when each component needs a look. Checked on 2026-11-12. To run the maintenance, ask Claude to "run maintenance"
> (the `maintain` skill).

| Component | Current version | End of life / event | Action needed | Urgency |
|---|---|---|---|---|
| Node.js | 24.24.0 (`node:24-alpine` pinned by digest in both Dockerfiles, 2026-12-16) | Supported until 30 Apr 2028 | Every quarter: pull `node:24-alpine` and update the digest (security patches); move to `node:26-alpine` (until Apr 2029) | Before Apr 2028 |
| Express | 4.22.3 (`npm audit fix`, 2026-12-16) | — | Express 5.3 is out (major: route patterns and error handling change) | Plan |
| dotenv | 16.6.1 | — | 18.0 is out (major). Node 22+ reads `.env` itself (`node --env-file`); consider dropping dotenv | Plan |
| fast-xml-parser | 5.12.1 (`npm audit fix`, 2026-12-16) | — | Up to date | ✅ |
| React / react-router-dom | 19.2.7 / 7.18.7 (router by `npm audit fix`, 2026-12-16) | — | React 19.3.1 is out | Next quarterly update |
| Vite / @vitejs/plugin-react / recharts / oxlint | 8.4.4 (`npm audit fix`, 2026-12-16) / 6.0.3 / 3.9.2 / 1.74.0 | — | 6.3.0 / 3.10.1 / 1.93.0 are out | Next quarterly update |
| Known vulnerabilities | `npm audit`: 0 in `server/` and `client/` (2026-12-16; was 8 incl. 1 critical, and 6 high) | — | Every quarter: `npm audit` in both, `npm audit fix` (not `--force` unread), rebuild the images | Next quarterly update |
| Market data sources | Finnhub free tier, Yahoo Finance public endpoints | Can change or limit access without notice (Yahoo's are unofficial) | Run the server tests monthly; when a source breaks, fix its parser and note the change here | Monthly, with the tests |
