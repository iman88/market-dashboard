import { existsSync, readFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import { loadJson, saveJson } from "./jsonFileStore.js";
import { computePositions } from "./calc.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = "transactions.json";

// One-time migration from the old shares+avgCost positions model: each
// existing position becomes a single synthetic "buy" transaction so nobody
// loses their tracked holdings when this ledger model replaced it.
function migrateLegacyPositions() {
  const legacyFile = path.join(__dirname, "..", "data", "positions.json");
  if (!existsSync(legacyFile)) return [];
  try {
    const legacy = JSON.parse(readFileSync(legacyFile, "utf-8"));
    return legacy.map((p) => ({
      id: p.id,
      symbol: p.symbol,
      type: "buy",
      shares: p.shares,
      price: p.costBasis,
      date: p.addedAt || new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

let transactions = loadJson(FILE, null);
if (transactions === null) {
  transactions = migrateLegacyPositions();
  saveJson(FILE, transactions);
}

function persist() {
  saveJson(FILE, transactions);
}

export function listTransactions() {
  return [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
}

export function getPositions() {
  return computePositions(transactions);
}

export function addTransaction({ symbol, type, shares, price, date }) {
  const upper = (symbol || "").trim().toUpperCase();
  if (!upper) throw new Error("Symbol is required");
  if (type !== "buy" && type !== "sell") throw new Error('Type must be "buy" or "sell"');
  if (!(shares > 0)) throw new Error("Shares must be a positive number");
  if (!(price >= 0)) throw new Error("Price must be a non-negative number");

  if (type === "sell") {
    const held = computePositions(transactions).find((p) => p.symbol === upper)?.shares || 0;
    if (shares > held) {
      throw new Error(`Cannot sell ${shares} shares of ${upper} — only ${held} held`);
    }
  }

  const tx = {
    id: `${upper}-${Date.now()}`,
    symbol: upper,
    type,
    shares,
    price,
    date: date || new Date().toISOString(),
  };
  transactions.push(tx);
  persist();
  return tx;
}

export function updateTransaction(id, { type, shares, price, date }) {
  const existing = transactions.find((t) => t.id === id);
  if (!existing) throw new Error(`Transaction "${id}" not found`);
  if (type !== "buy" && type !== "sell") throw new Error('Type must be "buy" or "sell"');
  if (!(shares > 0)) throw new Error("Shares must be a positive number");
  if (!(price >= 0)) throw new Error("Price must be a non-negative number");

  if (type === "sell") {
    const others = transactions.filter((t) => t.id !== id);
    const held = computePositions(others).find((p) => p.symbol === existing.symbol)?.shares || 0;
    if (shares > held) {
      throw new Error(`Cannot sell ${shares} shares of ${existing.symbol} — only ${held} held`);
    }
  }

  const updated = { ...existing, type, shares, price, date: date || existing.date };
  transactions = transactions.map((t) => (t.id === id ? updated : t));
  persist();
  return updated;
}

export function removeTransaction(id) {
  const next = transactions.filter((t) => t.id !== id);
  if (next.length === transactions.length) throw new Error(`Transaction "${id}" not found`);
  transactions = next;
  persist();
  return transactions;
}

// Clears every transaction for a symbol — used by the portfolio table's
// per-row remove, which closes out a holding entirely rather than editing
// individual ledger entries (that's what the transaction history table is for).
export function removeSymbol(symbol) {
  const upper = (symbol || "").trim().toUpperCase();
  transactions = transactions.filter((t) => t.symbol !== upper);
  persist();
  return transactions;
}
