import { getQuote } from "./yahoo.js";
import { cached } from "./cache.js";

const FX_CACHE_TTL_MS = 5 * 60 * 1000;

// Multiplier to convert 1 unit of `currency` into `target` (portfolio totals
// are aggregated into a single currency since positions can span multiple
// currencies — e.g. a EUR-denominated ETF next to a USD stock — and summing
// raw numbers across currencies silently produces a meaningless total).
// Returns null if the pair can't be resolved via Yahoo's FX pairs; callers
// should flag this rather than silently treating an unknown currency as
// already being in the target currency.
export async function getFxRate(currency, target = "EUR") {
  if (!currency) return null;
  if (currency === target) return 1;

  return cached(`fx:${currency}:${target}`, FX_CACHE_TTL_MS, async () => {
    const direct = await getQuote(`${currency}${target}=X`).catch(() => null);
    if (direct?.price) return direct.price;

    const inverse = await getQuote(`${target}${currency}=X`).catch(() => null);
    if (inverse?.price) return 1 / inverse.price;

    return null;
  });
}
