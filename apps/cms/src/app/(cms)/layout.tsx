import { requireAdminPage } from "@/lib/session";
import { Shell } from "@/components/Shell";

export const dynamic = "force-dynamic";

export default async function CmsLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();
  return <Shell email={admin.email}>{children}</Shell>;
}
