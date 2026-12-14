import { connection, database, GMAIL_CALLBACK, GMAIL_SCOPE, GMAIL_SENDER, hash, resultRedirect, seal, STATE_COOKIE, unseal, type GmailConfig } from "@/lib/gmail-connection";

// The admin session uses SameSite=Strict. The callback instead verifies a short-lived,
// HttpOnly Lax cookie and consumes the one-use state created by an authenticated admin.
export async function GET(request: Request) {
  try {
    const url = new URL(request.url), state = url.searchParams.get("state");
    const cookie = request.headers.get("cookie")?.split(";").map(s => s.trim()).find(s => s.startsWith(`${STATE_COOKIE}=`))?.slice(STATE_COOKIE.length + 1);
    if (!state || !/^[\w-]{43}$/.test(state) || state !== cookie) return resultRedirect("state");
    const pending = await database().prepare("DELETE FROM gmail_oauth_states WHERE state_hash = ? RETURNING verifier, revision, expires_at").bind(await hash(state)).first<{ verifier: string; revision: string; expires_at: number }>();
    if (!pending || pending.expires_at < Date.now()) return resultRedirect("state");
    if (url.searchParams.has("error")) return resultRedirect("cancelled");
    const code = url.searchParams.get("code"); if (!code || code.length > 4096) return resultRedirect("failed");
    const row = await connection(); if (!row || row.revision !== pending.revision) return resultRedirect("state");
    const config: GmailConfig = JSON.parse(await unseal(row.config));
    const response = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code, client_id: config.clientId, client_secret: config.clientSecret, redirect_uri: GMAIL_CALLBACK, grant_type: "authorization_code", code_verifier: await unseal(pending.verifier) }), signal: AbortSignal.timeout(15000) });
    if (!response.ok) return resultRedirect("failed");
    const token = await response.json() as { access_token?: string; refresh_token?: string; scope?: string };
    if (!token.access_token || !token.refresh_token || !token.scope?.split(" ").includes(GMAIL_SCOPE)) return resultRedirect("scope");
    const identity = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${token.access_token}` }, signal: AbortSignal.timeout(15000) });
    if (!identity.ok) return resultRedirect("failed");
    const user = await identity.json() as { email?: string; email_verified?: boolean };
    if (user.email?.toLowerCase() !== GMAIL_SENDER || user.email_verified !== true) return resultRedirect("account");
    const updated = await database().prepare("UPDATE gmail_connection SET refresh_token = ?, email = ?, connected_at = ? WHERE id = 1 AND revision = ? RETURNING id").bind(await seal(token.refresh_token), GMAIL_SENDER, new Date().toISOString(), row.revision).first();
    return resultRedirect(updated ? "connected" : "state");
  } catch { return resultRedirect("failed"); }
}
