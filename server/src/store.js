import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import { DEFAULT_WATCHLISTS } from "./watchlists.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");
const DATA_FILE = path.join(DATA_DIR, "watchlists.json");

function load() {
  if (existsSync(DATA_FILE)) {
    try {
      const persisted = JSON.parse(readFileSync(DATA_FILE, "utf-8"));
      // Backfill any region added to DEFAULT_WATCHLISTS after this file was
      // first written, without touching regions the user already has.
      let changed = false;
      for (const [region, symbols] of Object.entries(DEFAULT_WATCHLISTS)) {
        if (!(region in persisted)) {
          persisted[region] = structuredClone(symbols);
          changed = true;
        }
      }
      if (changed) writeFileSync(DATA_FILE, JSON.stringify(persisted, null, 2));
      return persisted;
    } catch {
      // fall through to defaults on corrupt file
    }
  }
  return structuredClone(DEFAULT_WATCHLISTS);
}

function persist() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(DATA_FILE, JSON.stringify(watchlists, null, 2));
}

const watchlists = load();

export function getWatchlist(region) {
  return watchlists[region] || null;
}

export function getRegions() {
  return Object.keys(watchlists);
}

export function addSymbol(region, symbol) {
  const list = watchlists[region];
  if (!list) throw new Error(`Unknown region: ${region}`);
  const upper = symbol.trim().toUpperCase();
  if (!upper) throw new Error("Symbol cannot be empty");
  if (!list.includes(upper)) {
    list.push(upper);
    persist();
  }
  return list;
}

export function removeSymbol(region, symbol) {
  const list = watchlists[region];
  if (!list) throw new Error(`Unknown region: ${region}`);
  const upper = symbol.trim().toUpperCase();
  const next = list.filter((s) => s !== upper);
  watchlists[region] = next;
  persist();
  return next;
}
