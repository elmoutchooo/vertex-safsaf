import { resortBrandStatements } from "./resort-brand-import";
const initialized = new WeakSet<D1Database>();
export async function ensureResortBrand(db:D1Database) {
 if(initialized.has(db)) return;
 const done=await db.prepare("SELECT key FROM content_imports WHERE key=?").bind("brand-altarys-palm-resort-v1").first();
 if(!done) await db.batch(resortBrandStatements.map(statement=>db.prepare(statement)));
 const pricingKey="palm-request-pricing-v1";
 const pricingDone=await db.prepare("SELECT key FROM content_imports WHERE key=?").bind(pricingKey).first();
 if(!pricingDone) await db.batch([
  db.prepare("UPDATE projects SET starting_price=0 WHERE slug='miraya' AND NOT EXISTS (SELECT 1 FROM content_imports WHERE key=?)").bind(pricingKey),
  db.prepare("UPDATE units SET price=0 WHERE project_id IN (SELECT id FROM projects WHERE slug='miraya') AND NOT EXISTS (SELECT 1 FROM content_imports WHERE key=?)").bind(pricingKey),
  db.prepare("INSERT OR IGNORE INTO content_imports(key) VALUES (?)").bind(pricingKey),
 ]);
 const mediaKey="palm-remove-avenue-photo-v1";
 const mediaDone=await db.prepare("SELECT key FROM content_imports WHERE key=?").bind(mediaKey).first();
 if(!mediaDone) await db.batch([
  db.prepare("DELETE FROM project_media WHERE project_id IN (SELECT id FROM projects WHERE slug='miraya') AND kind='IMAGE' AND url='/miraya/gallery/04.webp' AND NOT EXISTS (SELECT 1 FROM content_imports WHERE key=?)").bind(mediaKey),
  db.prepare("INSERT OR IGNORE INTO content_imports(key) VALUES (?)").bind(mediaKey),
 ]);
 initialized.add(db);
}
