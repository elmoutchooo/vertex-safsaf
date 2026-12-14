import { getAdminSession } from "@/lib/admin-auth";

export async function requireAdminPage() {
  return getAdminSession();
}

export async function requireAdminApi() {
  const admin = await getAdminSession();
  if (!admin) throw new Response("Authentication required", { status: 401 });
  return admin;
}
