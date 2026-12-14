import { env } from "cloudflare:workers";

/** One trusted origin for canonical URLs, OAuth redirects and CSRF checks. */
export function normalizeSiteOrigin(value: unknown): string {
  const configured = typeof value === "string" && value.trim() ? value.trim() : "http://localhost:5173";
  let url: URL;
  try { url = new URL(configured); } catch { throw new Error("ALTARYS_SITE_ORIGIN must be an absolute HTTP(S) origin."); }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash ||
      !(url.protocol === "https:" || (url.protocol === "http:" && local))) {
    throw new Error("ALTARYS_SITE_ORIGIN must be HTTPS (or HTTP localhost for local development), without a path, credentials, query or fragment.");
  }
  return url.origin;
}

export const SITE_ORIGIN = normalizeSiteOrigin((env as unknown as { ALTARYS_SITE_ORIGIN?: string }).ALTARYS_SITE_ORIGIN);
