import { authenticateAdmin, createAdminSessionCookie, isSecureRequest } from "@/lib/admin-auth";
import { reserveAdminLogin } from "@/lib/admin-login-limit";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    if (!await reserveAdminLogin(request)) return Response.json({ error: "Trop de tentatives. Réessayez dans 15 minutes." }, { status: 429, headers: { "Retry-After": "900", "Cache-Control": "no-store" } });
    let body: { email?: unknown; password?: unknown };
    try { body = await request.json(); } catch { return Response.json({ error: "Demande invalide." }, { status: 400, headers: { "Cache-Control": "no-store" } }); }
    const password = typeof body?.password === "string" ? body.password : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const identity = email.length > 254 || password.length > 1024 ? null : await authenticateAdmin(email, password);
    if (!identity) return Response.json({ error: "Identifiants incorrects." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    return Response.json({ ok: true }, { headers: { "Set-Cookie": await createAdminSessionCookie(isSecureRequest(request), identity), "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "Connexion momentanément indisponible." }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
