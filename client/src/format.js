// Shared number/currency formatting used across tables, cards, and detail
// pages. Yahoo quotes carry the instrument's native currency (USD, EUR, GBP,
// CHF, JPY, ...) per-symbol rather than assuming everything is USD, since a
// portfolio or tracked list can mix US, European, and Asian listings.

export function fmt(n, digits = 2) {
  if (n == null || Number.isNaN(n)) return "—";
  return n.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

// Returns just the symbol ($, €, £, ¥, ...) for a 3-letter ISO code, for
// callers composing their own string (e.g. "€120M"). Falls back to the raw
// code for anything Intl doesn't recognize as a currency.
export function currencySymbol(currency) {
  if (!currency) return "";
  try {
    const parts = new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    }).formatToParts(0);
    return parts.find((part) => part.type === "currency")?.value || currency;
  } catch {
    return currency;
  }
}

// Formats a monetary value with its proper currency symbol ($1,234.56,
// €1.234,56, £1,234.56, ...). Falls back to a plain number when the currency
// is missing or unrecognized, rather than guessing a currency.
export function fmtPrice(n, currency, digits = 2) {
  if (n == null || Number.isNaN(n)) return "—";
  if (!currency) return fmt(n, digits);
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(n);
  } catch {
    return `${fmt(n, digits)} ${currency}`;
  }
}