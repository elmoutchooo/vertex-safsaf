import { requireAdminApi } from "@/lib/authz";
import { connection, database, json, randomToken, sameOrigin, seal, validateGoogleConfig } from "@/lib/gmail-connection";
export async function GET() {
  try { await requireAdminApi(); const row = await connection(); return json({ configured: !!row, connected: !!row?.refresh_token, email: row?.email || null, connectedAt: row?.connected_at || null }); }
  catch (error) { return error instanceof Response ? error : json({ error: "Connexion e-mail indisponible." }, 503); }
}
export async function POST(request: Request) {
  try {
    await requireAdminApi(); sameOrigin(request);
    const body = await request.text();
    if (body.length > 16000) return json({ error: "Fichier trop volumineux." }, 400);
    let config;
    try { config = validateGoogleConfig(JSON.parse(body)); } catch (error) { return json({ error: error instanceof Error ? error.message : "Fichier invalide." }, 400); }
    await database().batch([
      database().prepare("INSERT INTO gmail_connection (id, config, revision) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET config=excluded.config, revision=excluded.revision, refresh_token=NULL, email=NULL, connected_at=NULL").bind(await seal(JSON.stringify(config)), randomToken()),
      database().prepare("DELETE FROM gmail_oauth_states"),
    ]);
    return json({ ok: true });
  } catch (error) { return error instanceof Response ? error : json({ error: "Impossible d’enregistrer la configuration." }, 503); }
}
export async function DELETE(request: Request) {
  try {
    await requireAdminApi(); sameOrigin(request);
    await database().batch([database().prepare("DELETE FROM gmail_connection"), database().prepare("DELETE FROM gmail_oauth_states")]);
    return json({ ok: true });
  } catch (error) { return error instanceof Response ? error : json({ error: "Impossible de déconnecter le compte." }, 503); }
}
