import { env } from "cloudflare:workers";
import { targaTourImportStatements } from "./targa-tour-import";
export async function ensureTargaTour() {
 const done = await env.DB.prepare("SELECT key FROM content_imports WHERE key=?").bind("targa-exterior-upload-v1").first();
 if (!done) await env.DB.batch(targaTourImportStatements.map(statement=>env.DB.prepare(statement)));
}
