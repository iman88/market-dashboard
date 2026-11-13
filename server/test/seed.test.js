import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "fs";
import { tmpdir } from "os";
import path from "path";
import { fileURLToPath } from "url";
import { loadJson } from "../src/jsonFileStore.js";
import { computePositions } from "../src/calc.js";

const SEED_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "seed");
const seed = (name) => JSON.parse(readFileSync(path.join(SEED_DIR, name), "utf-8"));

test("loadJson falls back to the seed file when the data file is missing", () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), "data-"));
  const seedDir = mkdtempSync(path.join(tmpdir(), "seed-"));
  writeFileSync(path.join(seedDir, "x.json"), '["FROM-SEED"]');
  assert.deepEqual(loadJson("x.json", [], { dataDir, seedDir }), ["FROM-SEED"]);
});

test("loadJson prefers the data file over the seed file", () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), "data-"));
  const seedDir = mkdtempSync(path.join(tmpdir(), "seed-"));
  writeFileSync(path.join(dataDir, "x.json"), "[]");
  writeFileSync(path.join(seedDir, "x.json"), '["FROM-SEED"]');
  assert.deepEqual(loadJson("x.json", null, { dataDir, seedDir }), []);
});

test("loadJson returns the default when neither file exists", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "empty-"));
  assert.equal(loadJson("x.json", null, { dataDir: dir, seedDir: dir }), null);
});

test("demo transactions reduce to the expected positions", () => {
  const bySymbol = Object.fromEntries(computePositions(seed("transactions.json")).map((p) => [p.symbol, p]));
  assert.equal(Object.keys(bySymbol).length, 6);
  assert.equal(bySymbol["AAPL"].shares, 15);
  assert.equal(bySymbol["NVDA"].shares, 12);
  assert.equal(bySymbol["NVDA"].realizedGainLoss, 8 * (145 - 120.25)); // 198
  assert.equal(bySymbol["EUNL.DE"].shares, 40);
  assert.equal(bySymbol["EUNL.DE"].costBasis, (25 * 98.4 + 15 * 104.2) / 40); // 100.575
});

test("demo transaction, favorite and alert ids are unique", () => {
  for (const file of ["transactions.json", "alerts.json"]) {
    const ids = seed(file).map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, file);
  }
  const favorites = seed("favorites.json");
  assert.equal(new Set(favorites).size, favorites.length);
});
