import { Router } from "express";
import { getQuote } from "../yahoo.js";
import { listAlerts, addAlert, removeAlert } from "../alerts-store.js";
import { alertTriggered } from "../calc.js";

const router = Router();

router.get("/", async (req, res) => {
  const alerts = listAlerts();

  try {
    const results = await Promise.allSettled(alerts.map((a) => getQuote(a.symbol)));
    const enriched = alerts.map((a, i) => {
      const quote = results[i].status === "fulfilled" ? results[i].value : null;
      return {
        ...a,
        currentPrice: quote?.price ?? null,
        name: quote?.name ?? null,
        currency: quote?.currency ?? null,
        triggered: alertTriggered(a.condition, a.target, quote?.price ?? null),
      };
    });
    res.json(enriched);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.post("/", (req, res) => {
  const { symbol, condition, target } = req.body || {};
  try {
    const alert = addAlert({ symbol, condition, target: Number(target) });
    res.status(201).json(alert);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete("/:id", (req, res) => {
  try {
    const alerts = removeAlert(req.params.id);
    res.json({ alerts });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
