import { listEditors, listInvites } from "@/lib/editors";
import { requireOwnerPage } from "@/lib/session";
import { EditorsView } from "@/components/EditorsView";

export default async function EditorsPage() {
  const me = await requireOwnerPage();
  const [rows, invites] = await Promise.all([listEditors(), listInvites()]);
  return <EditorsView rows={rows} invites={invites} myUid={me.uid} />;
}
