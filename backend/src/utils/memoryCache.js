const store = new Map();

/** Small in-process cache for busy public reads. Admin writes clear it. */
export async function cached(key, ttlMs, load) {
  const hit = store.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  const value = await load();
  if (store.size > 500) store.delete(store.keys().next().value);
  store.set(key, { value, expires: Date.now() + ttlMs });
  return value;
}
export const clearCache = () => store.clear();
