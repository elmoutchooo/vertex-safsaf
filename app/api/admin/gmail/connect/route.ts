import { requireAdminApi } from "@/lib/authz";
import { connection, database, GMAIL_CALLBACK, GMAIL_SCOPE, GMAIL_SENDER, hash, randomToken, sameOrigin, seal, SITE_ORIGIN, stateCookie, unseal, type GmailConfig } from "@/lib/gmail-connection";
export async function POST(request: Request) {
  try {
    await requireAdminApi(); sameOrigin(request);
    const row = await connection(); if (!row) return Response.redirect(`${SITE_ORIGIN}/admin/email?gmail=missing`, 303);
    const config: GmailConfig = JSON.parse(await unseal(row.config));
    const state = randomToken(), verifier = randomToken();
    await database().batch([
      database().prepare("DELETE FROM gmail_oauth_states WHERE expires_at < ?").bind(Date.now()),
      database().prepare("INSERT INTO gmail_oauth_states (state_hash, verifier, revision, expires_at) VALUES (?, ?, ?, ?)").bind(await hash(state), await seal(verifier), row.revision, Date.now() + 600000),
    ]);
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({ client_id: config.clientId, redirect_uri: GMAIL_CALLBACK, response_type: "code", scope: `openid email ${GMAIL_SCOPE}`, access_type: "offline", prompt: "consent", login_hint: GMAIL_SENDER, state, code_challenge: await hash(verifier), code_challenge_method: "S256" }).toString();
    return new Response(null, { status: 303, headers: { Location: url.href, "Set-Cookie": stateCookie(state, 600), "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  } catch (error) { return error instanceof Response ? error : Response.redirect(`${SITE_ORIGIN}/admin/email?gmail=failed`, 303); }
}
