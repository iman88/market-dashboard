import { loadJson, saveJson } from "./jsonFileStore.js";

const FILE = "alerts.json";
let alerts = loadJson(FILE, []);

function persist() {
  saveJson(FILE, alerts);
}

export function listAlerts() {
  return alerts;
}

export function addAlert({ symbol, condition, target }) {
  const upper = (symbol || "").trim().toUpperCase();
  if (!upper) throw new Error("Symbol is required");
  if (condition !== "above" && condition !== "below") {
    throw new Error('Condition must be "above" or "below"');
  }
  if (!(target > 0)) throw new Error("Target price must be a positive number");

  const alert = {
    id: `${upper}-${Date.now()}`,
    symbol: upper,
    condition,
    target,
    createdAt: new Date().toISOString(),
  };
  alerts.push(alert);
  persist();
  return alert;
}

export function removeAlert(id) {
  const next = alerts.filter((a) => a.id !== id);
  if (next.length === alerts.length) throw new Error(`Alert "${id}" not found`);
  alerts = next;
  persist();
  return alerts;
}
