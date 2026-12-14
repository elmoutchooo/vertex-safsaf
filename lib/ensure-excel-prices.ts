import prices from "./targa-excel-prices.json";
const initialized = new WeakSet<D1Database>();
const key = "targa-excel-prices-2026-10-22-v1";
export async function ensureExcelPrices(db: D1Database) {
 if (initialized.has(db)) return;
 const done = await db.prepare("SELECT key FROM content_imports WHERE key=?").bind(key).first();
 if (!done) {
  const inventory = await db.prepare("SELECT unit_number,interior_surface,terrace_surface FROM units WHERE project_id=(SELECT id FROM projects WHERE slug='targa-island')").all<{unit_number:string;interior_surface:number;terrace_surface:number|null}>();
  const byNumber = new Map(inventory.results.map(unit=>[unit.unit_number,unit]));
  if (byNumber.size !== prices.length || prices.some(price=>{
   const unit=byNumber.get(price.unitNumber);
   return !unit || unit.interior_surface!==price.interiorSurface || (unit.terrace_surface||0)!==price.terraceSurface;
  })) throw new Error("Targa Excel prices: inventory does not match the verified workbook");
  await db.batch([
   ...prices.map(price=>db.prepare("UPDATE units SET price=? WHERE unit_number=? AND project_id=(SELECT id FROM projects WHERE slug='targa-island') AND NOT EXISTS (SELECT 1 FROM content_imports WHERE key=?)").bind(price.price,price.unitNumber,key)),
   db.prepare("UPDATE projects SET starting_price=? WHERE slug='targa-island' AND NOT EXISTS (SELECT 1 FROM content_imports WHERE key=?)").bind(Math.min(...prices.map(price=>price.price)),key),
   db.prepare("INSERT OR IGNORE INTO content_imports(key) VALUES (?)").bind(key),
  ]);
 }
 initialized.add(db);
}
