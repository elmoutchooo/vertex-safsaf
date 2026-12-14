import { env } from "cloudflare:workers";

const WINDOW_MS = 60_000;
const LIMIT = 5;

export async function reserveLeadRequest(request: Request, now = Date.now()) {
  // Only the edge-owned address is trusted; forwarded headers are client-controlled.
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const secret = (env as unknown as { ALTARYS_ADMIN_SESSION_SECRET?: string }).ALTARYS_ADMIN_SESSION_SECRET;
  if (!secret || !env.DB) throw new Error("Request protection unavailable");
  const encoder = new TextEncoder();
  const hmac = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = await crypto.subtle.sign("HMAC", hmac, encoder.encode(`lead-request:${ip}`));
  const key = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  await env.DB.prepare("DELETE FROM public_request_limits WHERE reset_at <= ?").bind(now).run();
  // One atomic reservation prevents parallel requests and separate workers from
  // passing the same last available attempt. Blocked requests do not extend it.
  const row = await env.DB.prepare(`INSERT INTO public_request_limits (key, count, reset_at) VALUES (?, 1, ?)
    ON CONFLICT(key) DO UPDATE SET
      count = CASE WHEN reset_at <= ? THEN 1 ELSE count + 1 END,
      reset_at = CASE WHEN reset_at <= ? THEN excluded.reset_at ELSE reset_at END
    WHERE reset_at <= ? OR count < ?
    RETURNING reset_at`).bind(key, now + WINDOW_MS, now, now, now, LIMIT).first<{ reset_at: number }>();
  return Boolean(row);
}
