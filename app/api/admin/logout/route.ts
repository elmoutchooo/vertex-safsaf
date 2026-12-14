import { clearAdminSessionCookie, isSecureRequest } from "@/lib/admin-auth";
export async function GET(request: Request) { return new Response(null, { status: 303, headers: { Location: new URL("/admin", request.url).toString(), "Set-Cookie": clearAdminSessionCookie(isSecureRequest(request)), "Cache-Control": "no-store" } }); }
export async function POST(request: Request) { return Response.json({ ok: true }, { headers: { "Set-Cookie": clearAdminSessionCookie(isSecureRequest(request)), "Cache-Control": "no-store" } }); }
