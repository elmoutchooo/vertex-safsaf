import { requireAdminPage } from "@/lib/authz";
import { getAdminSnapshot } from "@/lib/data";
import { AdminDashboard } from "@/components/AdminDashboard";
import { AdminLogin } from "@/components/AdminLogin";
export const dynamic = "force-dynamic";
export default async function AdminPage(){const admin=await requireAdminPage();if(!admin)return <AdminLogin/>;const data=await getAdminSnapshot();return <AdminDashboard admin={admin} data={data}/>;}
