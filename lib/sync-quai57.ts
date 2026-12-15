/**
 * Keeps Le Quai 57 availability and prices in step with the residence's own site.
 * Source: the public apartment list used by lequai57-altarys.com.
 * Runs from the Worker cron trigger and, throttled, on normal traffic.
 */
export const QUAI57_FEED_URL = "https://www.lequai57-altarys.com/data/lots.json";
export const QUAI57_SYNC_INTERVAL_MS = 10 * 60 * 1000;

type FeedLot = { n: number; statut: string; prix: number };
const STATUS: Record<string, "AVAILABLE" | "RESERVED" | "SOLD"> = { disponible: "AVAILABLE", reserve: "RESERVED", "réservé": "RESERVED", reserved: "RESERVED", vendu: "SOLD", sold: "SOLD" };

export type Quai57SyncResult = { checked: number; changed: number };

/** Validates the feed; throws rather than writing anything doubtful. */
export function parseQuai57Feed(data: unknown) {
  if (!Array.isArray(data) || data.length < 50 || data.length > 70) throw new Error("Le Quai 57 feed: unexpected size");
  const seen = new Set<number>();
  return (data as FeedLot[]).map(lot => {
    const status = STATUS[String(lot?.statut ?? "").toLowerCase()];
    const price = Math.round(Number(lot?.prix));
    if (!Number.isInteger(lot?.n) || lot.n < 1 || seen.has(lot.n)) throw new Error("Le Quai 57 feed: bad apartment number");
    if (!status) throw new Error(`Le Quai 57 feed: unknown status for N° ${lot.n}`);
    if (!Number.isFinite(price) || price < 100_000 || price > 50_000_000) throw new Error(`Le Quai 57 feed: bad price for N° ${lot.n}`);
    seen.add(lot.n);
    return { unitNumber: `LQ-${String(lot.n).padStart(2, "0")}`, status, price };
  });
}

export async function syncQuai57(db: D1Database, fetcher: typeof fetch = fetch): Promise<Quai57SyncResult> {
  const response = await fetcher(QUAI57_FEED_URL, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`Le Quai 57 feed: HTTP ${response.status}`);
  const lots = parseQuai57Feed(await response.json());
  const project = await db.prepare("SELECT id FROM projects WHERE slug='le-quai-57'").first<{ id: number }>();
  if (!project) return { checked: 0, changed: 0 };
  const results = await db.batch([
    ...lots.map(lot => db.prepare("UPDATE units SET status=?, price=?, updated_at=CURRENT_TIMESTAMP WHERE project_id=? AND unit_number=? AND (status<>? OR price<>?)").bind(lot.status, lot.price, project.id, lot.unitNumber, lot.status, lot.price)),
    db.prepare("UPDATE projects SET starting_price=(SELECT MIN(price) FROM units WHERE project_id=?) WHERE id=?").bind(project.id, project.id),
  ]);
  const changed = results.slice(0, lots.length).reduce((sum, r) => sum + (r.meta?.changes ?? 0), 0);
  return { checked: lots.length, changed };
}

let lastRun = 0;
/** At most one sync per interval per Worker isolate; never blocks the response. */
export function scheduleQuai57Sync(db: D1Database, waitUntil: (p: Promise<unknown>) => void) {
  const now = Date.now();
  if (now - lastRun < QUAI57_SYNC_INTERVAL_MS) return;
  lastRun = now;
  waitUntil(syncQuai57(db).then(r => { if (r.changed) console.log(`Le Quai 57: ${r.changed} appartement(s) mis à jour`); }).catch(error => console.warn(String(error))));
}
