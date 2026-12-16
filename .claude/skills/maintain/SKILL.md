---
name: maintain
description: Run the periodic maintenance of this repo - check every row of the README "Maintenance & planned updates" table against current releases, apply the updates that are due one at a time with tests and build green, and refresh the table. Use when asked for maintenance, upgrades, or "is anything outdated".
---

# Maintain the repo

The README section "🔄 Maintenance & planned updates" is the checklist. Work through it row by row.

1. **Check what is current** (do not rely on memory):
   - npm packages: `npm outdated` in `server/` and in `client/`.
   - Node.js support dates: https://endoflife.date/api/nodejs.json (use an LTS line).
   - Known vulnerabilities: `npm audit` in `server/` and in `client/`. Fix with `npm audit fix` (never `--force`
     without reading what it upgrades), then rebuild the images; a high or critical one that stays is its own ⚠️ row.
2. **Apply one update at a time**, each as its own change:
   - `npm install <package>@<version>` in the right folder, so package-lock.json changes with it;
   - server: `npm test`; client: `npm run lint` and `npm run build`;
   - then `docker compose up --build` and open the app once: quotes load, a stock page renders.
3. **Node.js**: change both Dockerfiles together and pin the image digest: `docker pull node:<major>-alpine`, copy the
   `Digest:` line into both `FROM` lines and their comment. Refresh the digest every quarter even without a major
   change (security patches), then `docker compose build --no-cache`.
4. **Market data sources**: if a test or the app shows a source failing, check whether the provider changed
   its response, fix the parser, and record it in the table.
5. **Update the table**: new current versions, end-of-life dates, urgency (✅ when nothing is due) and the
   "Checked on" date. Tell the user what changed and what is still due.

Never upgrade as a side effect of other work, and never commit or push without the user's approval.
