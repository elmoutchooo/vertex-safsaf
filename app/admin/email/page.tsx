import { requireAdminPage } from "@/lib/authz";
import { AdminLogin } from "@/components/AdminLogin";
import { GmailSetup } from "@/components/GmailSetup";
import { GMAIL_CALLBACK } from "@/lib/gmail-connection";
export const dynamic = "force-dynamic";
export default async function EmailSetupPage() {
  if (!await requireAdminPage()) return <AdminLogin/>;
  return <GmailSetup callback={GMAIL_CALLBACK}/>;
}
