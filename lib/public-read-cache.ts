// Cache resolved public reads briefly, never request-owned promises or admin data.
// Inventory can lag by at most 15 seconds; reservation writes always check the DB.
const entries = new Map<string, { value: unknown; expires: number }>();
export function readPublicCache<T>(key: string): T | undefined {
  const entry = entries.get(key);
  if (!entry) return undefined;
  if (entry.expires <= Date.now()) { entries.delete(key); return undefined; }
  return entry.value as T;
}
export function writePublicCache<T>(key: string, value: T): T {
  if (value == null) return value;
  if (entries.size >= 64) entries.delete(entries.keys().next().value!);
  entries.set(key, { value, expires: Date.now() + 15_000 });
  return value;
}
