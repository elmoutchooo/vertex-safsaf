import { env } from "cloudflare:workers";

import { SITE_ORIGIN } from "./site-origin";
export { SITE_ORIGIN };
export const GMAIL_CALLBACK = `${SITE_ORIGIN}/api/admin/gmail/callback`;
export const GMAIL_SENDER = "social@altarys-groupimmo.com";
export const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.send";
const secureOrigin = SITE_ORIGIN.startsWith("https://");
export const STATE_COOKIE = secureOrigin ? "__Host-altarys_gmail_state" : "altarys_gmail_state";
const encoder = new TextEncoder();
export type GmailConfig = { clientId: string; clientSecret: string };

export function database() { return env.DB; }
export function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64url(value: string) {
  return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
}
export function randomToken() { return base64url(crypto.getRandomValues(new Uint8Array(32))); }
export async function hash(value: string) { return base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)))); }
async function encryptionKey() {
  const secret = (env as unknown as { ALTARYS_ADMIN_SESSION_SECRET?: string }).ALTARYS_ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("Encryption unavailable");
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: encoder.encode("altarys-gmail-v1"), info: encoder.encode(SITE_ORIGIN) }, key, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function seal(value: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await encryptionKey(), encoder.encode(value));
  return `${base64url(iv)}.${base64url(new Uint8Array(encrypted))}`;
}
export async function unseal(value: string) {
  const [iv, data] = value.split(".");
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64url(iv) }, await encryptionKey(), fromBase64url(data)));
}
export type Connection = { config: string; revision: string; refresh_token: string | null; email: string | null; connected_at: string | null };
export function connection() { return database().prepare("SELECT config, revision, refresh_token, email, connected_at FROM gmail_connection WHERE id = 1").first<Connection>(); }
export function sameOrigin(request: Request) {
  if (request.headers.get("origin") !== SITE_ORIGIN) throw new Response("Forbidden", { status: 403 });
}
export function json(data: unknown, status = 200) { return Response.json(data, { status, headers: { "Cache-Control": "no-store" } }); }
export function stateCookie(value: string, age: number) { return `${STATE_COOKIE}=${value}; Path=/; Max-Age=${age}; HttpOnly${secureOrigin ? "; Secure" : ""}; SameSite=Lax`; }
export function resultRedirect(result: string) {
  return new Response(null, { status: 303, headers: { Location: `${SITE_ORIGIN}/admin/email?gmail=${result}`, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "Set-Cookie": stateCookie("", 0) } });
}
export function validateGoogleConfig(body: unknown): GmailConfig {
  const web = (body as { web?: { client_id?: unknown; client_secret?: unknown; redirect_uris?: unknown } })?.web;
  if (!web || typeof web.client_id !== "string" || !/^[\w-]+\.apps\.googleusercontent\.com$/.test(web.client_id) || typeof web.client_secret !== "string" || web.client_secret.length < 8 || web.client_secret.length > 512 || !Array.isArray(web.redirect_uris) || !web.redirect_uris.includes(GMAIL_CALLBACK)) {
    throw new Error("Importez le fichier JSON du client Application Web, avec l’URI de redirection indiquée sur cette page.");
  }
  return { clientId: web.client_id, clientSecret: web.client_secret };
}
