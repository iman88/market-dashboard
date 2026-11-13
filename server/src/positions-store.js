import { loadJson, saveJson } from "./jsonFileStore.js";

const FILE = "positions.json";
let positions = loadJson(FILE, []);

function persist() {
  saveJson(FILE, positions);
}

export function listPositions() {
  return positions;
}

export function addPosition({ symbol, shares, costBasis }) {
  const upper = (symbol || "").trim().toUpperCase();
  if (!upper) throw new Error("Symbol is required");
  if (!(shares > 0)) throw new Error("Shares must be a positive number");
  if (!(costBasis >= 0)) throw new Error("Cost basis must be a non-negative number");

  const position = {
    id: `${upper}-${Date.now()}`,
    symbol: upper,
    shares,
    costBasis,
    addedAt: new Date().toISOString(),
  };
  positions.push(position);
  persist();
  return position;
}

export function removePosition(id) {
  const next = positions.filter((p) => p.id !== id);
  if (next.length === positions.length) throw new Error(`Position "${id}" not found`);
  positions = next;
  persist();
  return positions;
}
