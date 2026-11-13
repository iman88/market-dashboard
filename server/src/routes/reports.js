import { Router } from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const router = Router();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORTS_DIR = path.resolve(__dirname, "../../../reports");

// Restricts to the trading-agent report naming convention (SYMBOL-YYYY-MM-DD.md)
// and excludes "/" so a decoded req.params.id can never escape REPORTS_DIR.
const SAFE_FILENAME_RE = /^[A-Za-z0-9._^-]+-\d{4}-\d{2}-\d{2}\.md$/;
const PARSE_RE = /^(.+)-(\d{4}-\d{2}-\d{2})\.md$/;

function parseMeta(filename, content) {
  const match = filename.match(PARSE_RE);
  const symbol = match ? match[1] : filename.replace(/\.md$/, "");
  const date = match ? match[2] : null;

  const titleMatch = content.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1].replace(/^Trading Agent Evaluation Report\s+—\s+/, "") : symbol;

  const recommendation = content.match(/\|\s*\*\*Recommendation\*\*\s*\|\s*\*\*(.+?)\*\*\s*\|/)?.[1]?.trim() ?? null;
  const composite = content.match(/\|\s*\*\*Composite Score\*\*\s*\|\s*(.+?)\s*\|/)?.[1]?.trim() ?? null;
  const confidence = content.match(/\|\s*\*\*Confidence\*\*\s*\|\s*(.+?)\s*\|/)?.[1]?.trim() ?? null;

  return { id: filename, symbol, date, title, recommendation, composite, confidence };
}

router.get("/", async (req, res) => {
  try {
    const files = await fs.readdir(REPORTS_DIR);
    const mdFiles = files.filter((f) => SAFE_FILENAME_RE.test(f));
    const reports = await Promise.all(
      mdFiles.map(async (filename) => {
        const content = await fs.readFile(path.join(REPORTS_DIR, filename), "utf-8");
        return parseMeta(filename, content);
      }),
    );
    reports.sort((a, b) => (b.date || "").localeCompare(a.date || "") || a.symbol.localeCompare(b.symbol));
    res.json(reports);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  const { id } = req.params;
  if (!SAFE_FILENAME_RE.test(id)) {
    return res.status(400).json({ error: "Invalid report id" });
  }

  const filePath = path.join(REPORTS_DIR, id);
  if (path.dirname(filePath) !== REPORTS_DIR) {
    return res.status(400).json({ error: "Invalid report id" });
  }

  try {
    const content = await fs.readFile(filePath, "utf-8");
    res.json({ ...parseMeta(id, content), content });
  } catch (err) {
    res.status(404).json({ error: "Report not found" });
  }
});

export default router;
