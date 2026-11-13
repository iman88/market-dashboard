import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");
// Demo data shipped with the repo. Used only when the file is missing from
// DATA_DIR (a fresh clone); saves always go to DATA_DIR, so seed/ never changes.
const SEED_DIR = path.join(__dirname, "..", "seed");

function readJson(file) {
  if (!existsSync(file)) return undefined;
  try {
    return JSON.parse(readFileSync(file, "utf-8"));
  } catch {
    return undefined; // corrupt file: fall through to the next source
  }
}

export function loadJson(filename, defaultValue, { dataDir = DATA_DIR, seedDir = SEED_DIR } = {}) {
  const fromData = readJson(path.join(dataDir, filename));
  if (fromData !== undefined) return fromData;
  const fromSeed = readJson(path.join(seedDir, filename));
  if (fromSeed !== undefined) return fromSeed;
  return structuredClone(defaultValue);
}

export function saveJson(filename, data) {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(path.join(DATA_DIR, filename), JSON.stringify(data, null, 2));
}
