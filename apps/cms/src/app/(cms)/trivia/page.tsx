import { contentTypes } from "@/lib/content";
import { listSetRows } from "@/lib/data";
import { requireAdminPage } from "@/lib/session";
import { ListView } from "@/components/ListView";

export default async function TriviaSetsPage() {
  await requireAdminPage();
  const rows = await listSetRows();
  const def = contentTypes["trivia-sets"];
  return <ListView type="trivia-sets" label={def.label} singular={def.singular} rows={rows} basePath="/trivia" />;
}
