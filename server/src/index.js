import "dotenv/config";
import express from "express";
import cors from "cors";
import moversRouter from "./routes/movers.js";
import newsRouter from "./routes/news.js";
import watchlistRouter from "./routes/watchlist.js";
import historyRouter from "./routes/history.js";
import symbolRouter from "./routes/symbol.js";
import searchRouter from "./routes/search.js";
import indexesRouter from "./routes/indexes.js";
import positionsRouter from "./routes/positions.js";
import alertsRouter from "./routes/alerts.js";
import favoritesRouter from "./routes/favorites.js";
import earningsRouter from "./routes/earnings.js";
import reportsRouter from "./routes/reports.js";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/movers", moversRouter);
app.use("/api/news", newsRouter);
app.use("/api/watchlist", watchlistRouter);
app.use("/api/history", historyRouter);
app.use("/api/symbol", symbolRouter);
app.use("/api/search", searchRouter);
app.use("/api/indexes", indexesRouter);
app.use("/api/positions", positionsRouter);
app.use("/api/alerts", alertsRouter);
app.use("/api/favorites", favoritesRouter);
app.use("/api/earnings", earningsRouter);
app.use("/api/reports", reportsRouter);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`API server listening on http://localhost:${PORT}`);
});
