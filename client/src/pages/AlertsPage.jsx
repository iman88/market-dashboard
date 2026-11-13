import { useEffect, useRef, useState } from "react";
import SymbolPicker from "../components/shared/SymbolPicker";
import AlertsTable from "../components/alerts/AlertsTable";
import StaleIndicator from "../components/shared/StaleIndicator";
import { usePolling } from "../hooks/usePolling";
import { getAlerts, addAlert, removeAlert } from "../api";

const REFRESH_MS = 30_000;

function notifyTriggered(alert) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const verb = alert.condition === "above" ? "rose above" : "fell below";
  new Notification(`${alert.symbol} alert triggered`, {
    body: `${alert.symbol} ${verb} ${alert.target}. Current price: ${alert.currentPrice}`,
  });
}

export default function AlertsPage() {
  const [symbol, setSymbol] = useState("");
  const [condition, setCondition] = useState("above");
  const [target, setTarget] = useState("");
  const [formError, setFormError] = useState("");
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );
  const prevTriggered = useRef(new Set());

  const { data: alerts, loading, error, lastUpdated, reload } = usePolling(getAlerts, REFRESH_MS, []);

  useEffect(() => {
    if (!alerts) return;
    const newlyTriggered = alerts.filter((a) => a.triggered && !prevTriggered.current.has(a.id));
    newlyTriggered.forEach(notifyTriggered);
    prevTriggered.current = new Set(alerts.filter((a) => a.triggered).map((a) => a.id));
  }, [alerts]);

  function requestPermission() {
    if (typeof Notification === "undefined") return;
    Notification.requestPermission().then(setNotifPermission);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setFormError("");
      await addAlert(symbol.trim(), condition, Number(target));
      setSymbol("");
      setTarget("");
      await reload();
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function handleRemove(id) {
    await removeAlert(id);
    await reload();
  }

  return (
    <div className="alerts-page">
      <div className="page-header">
        <h1>Price Alerts</h1>
        <StaleIndicator lastUpdated={lastUpdated} />
      </div>

      {notifPermission === "default" ? (
        <div className="notice">
          <span>Enable browser notifications to get alerted the moment a target is hit.</span>
          <button onClick={requestPermission}>Enable notifications</button>
        </div>
      ) : null}

      {error ? <p className="error">{error}</p> : null}

      <div className="panel">
        <AlertsTable alerts={alerts || []} onRemove={handleRemove} loading={loading} />
      </div>

      <div className="panel">
        <h3>Add Alert</h3>
        <form className="inline-form" onSubmit={handleSubmit}>
          <SymbolPicker value={symbol} onChange={setSymbol} placeholder="Symbol" />
          <select value={condition} onChange={(e) => setCondition(e.target.value)} aria-label="Alert condition">
            <option value="above">Price rises above</option>
            <option value="below">Price falls below</option>
          </select>
          <input
            type="number"
            step="any"
            min="0"
            placeholder="Target price"
            aria-label="Target price"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            required
          />
          <button type="submit">Add</button>
        </form>
        {formError ? <p className="error">{formError}</p> : null}
      </div>
    </div>
  );
}
