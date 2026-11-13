import { loadJson, saveJson } from "./jsonFileStore.js";

// The user's personal, cross-category watchlist — a flat symbol list with no
// region/asset-class scoping, distinct from the per-region "universe" lists
// in store.js that power movers/rankings.
const FILE = "favorites.json";
let favorites = loadJson(FILE, []);

function persist() {
  saveJson(FILE, favorites);
}

export function listFavorites() {
  return favorites;
}

export function addFavorite(symbol) {
  const upper = (symbol || "").trim().toUpperCase();
  if (!upper) throw new Error("Symbol is required");
  if (!favorites.includes(upper)) {
    favorites.push(upper);
    persist();
  }
  return favorites;
}

export function removeFavorite(symbol) {
  const upper = (symbol || "").trim().toUpperCase();
  favorites = favorites.filter((s) => s !== upper);
  persist();
  return favorites;
}
