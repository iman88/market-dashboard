import { useEffect, useState } from "react";
import SymbolPicker from "../components/shared/SymbolPicker";
import PortfolioTable from "../components/portfolio/PortfolioTable";
import TransactionsTable from "../components/portfolio/TransactionsTable";
import AllocationBar from "../components/portfolio/AllocationBar";
import StaleIndicator from "../components/shared/StaleIndicator";
import { usePolling } from "../hooks/usePolling";
import {
  getPositions,
  getTransactions,
  addTransaction,
  updateTransaction,
  removeTransaction,
  removePositionSymbol,
} from "../api";
import { fmt, fmtPrice } from "../format";

const REFRESH_MS = 30_000;

export default function PortfolioPage() {
  const [symbol, setSymbol] = useState("");
  const [type, setType] = useState("buy");
  const [shares, setShares] = useState("");
  const [price, setPrice] = useState("");
  const [date, setDate] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  const { data, loading, error, lastUpdated, reload } = usePolling(getPositions, REFRESH_MS, []);
  const {
    data: transactions,
    loading: transactionsLoading,
    reload: reloadTransactions,
  } = usePolling(getTransactions, REFRESH_MS, []);

  useEffect(() => {
    if (!formSuccess) return;
    const timer = setTimeout(() => setFormSuccess(""), 5000);
    return () => clearTimeout(timer);
  }, [formSuccess]);

  const positions = data?.positions || [];
  const summary = data?.summary || {
    currency: "EUR",
    totalCost: 0,
    totalValue: 0,
    totalGainLoss: 0,
    totalGainLossPercent: null,
    realizedGainLoss: 0,
    hasUnconvertible: false,
  };

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setFormError("");
      setFormSuccess("");
      const upper = symbol.trim().toUpperCase();
      await addTransaction(upper, type, Number(shares), Number(price), date || undefined);
      setFormSuccess(`${type === "buy" ? "Bought" : "Sold"} ${shares} ${upper} @ ${price} — recorded.`);
      setSymbol("");
      setShares("");
      setPrice("");
      setDate("");
      await Promise.all([reload(), reloadTransactions()]);
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function handleRemoveSymbol(sym) {
    await removePositionSymbol(sym);
    await Promise.all([reload(), reloadTransactions()]);
  }

  async function handleRemoveTransaction(id) {
    await removeTransaction(id);
    await Promise.all([reload(), reloadTransactions()]);
  }

  async function handleEditTransaction(id, fields) {
    await updateTransaction(id, fields.type, fields.shares, fields.price, fields.date);
    await Promise.all([reload(), reloadTransactions()]);
  }

  return (
    <div className="portfolio-page">
      <div className="page-header">
        <h1>Portfolio</h1>
        <StaleIndicator lastUpdated={lastUpdated} />
      </div>

      <div className="portfolio-summary">
        <div>
          <span className="summary-label">Total Value ({summary.currency})</span>
          <span className="summary-value">{fmtPrice(summary.totalValue, summary.currency)}</span>
        </div>
        <div>
          <span className="summary-label">Total Cost ({summary.currency})</span>
          <span className="summary-value">{fmtPrice(summary.totalCost, summary.currency)}</span>
        </div>
        <div>
          <span className="summary-label">Unrealized Gain/Loss</span>
          <span className={`summary-value ${summary.totalGainLoss >= 0 ? "up" : "down"}`}>
            {summary.totalGainLoss >= 0 ? "+" : ""}
            {fmtPrice(summary.totalGainLoss, summary.currency)}
            {summary.totalGainLossPercent != null
              ? ` (${summary.totalGainLossPercent >= 0 ? "+" : ""}${fmt(summary.totalGainLossPercent)}%)`
              : ""}
          </span>
        </div>
        <div>
          <span className="summary-label">Realized Gain/Loss</span>
          <span className={`summary-value ${summary.realizedGainLoss >= 0 ? "up" : "down"}`}>
            {summary.realizedGainLoss >= 0 ? "+" : ""}
            {fmtPrice(summary.realizedGainLoss, summary.currency)}
          </span>
        </div>
      </div>

      {summary.hasUnconvertible ? (
        <p className="error">
          Couldn't resolve a {summary.currency} exchange rate for one or more holdings — totals above may be understated.
        </p>
      ) : null}

      {positions.length > 0 ? <AllocationBar positions={positions} /> : null}

      {error ? <p className="error">{error}</p> : null}

      <div className="panel">
        <PortfolioTable positions={positions} onRemove={handleRemoveSymbol} loading={loading} />
      </div>

      <div className="panel">
        <h3>Record Transaction</h3>
        <form className="inline-form" onSubmit={handleSubmit}>
          <SymbolPicker value={symbol} onChange={setSymbol} placeholder="Symbol" />
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Transaction type">
            <option value="buy">Buy</option>
            <option value="sell">Sell</option>
          </select>
          <input
            type="number"
            step="any"
            min="0"
            placeholder="Shares"
            aria-label="Shares"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            required
          />
          <input
            type="number"
            step="any"
            min="0"
            placeholder="Price / share"
            aria-label="Price per share"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
          <input type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} />
          <button type="submit">Add</button>
        </form>
        {formError ? <p className="error">{formError}</p> : null}
        {formSuccess ? <p className="action-confirm">✓ {formSuccess}</p> : null}
      </div>

      <div className="panel">
        <h3>Transaction History</h3>
        <TransactionsTable
          transactions={transactions || []}
          onEdit={handleEditTransaction}
          onRemove={handleRemoveTransaction}
          loading={transactionsLoading}
        />
      </div>
    </div>
  );
}
