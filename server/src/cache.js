const store = new Map();

export function getCached(key) {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

export function setCached(key, value, ttlMs) {
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export async function cached(key, ttlMs, fn) {
  const hit = getCached(key);
  if (hit) return hit;
  const value = await fn();
  setCached(key, value, ttlMs);
  return value;
}
