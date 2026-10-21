import { contentTypes } from "@/lib/content";
import { listSetRows } from "@/lib/data";
import { requireEditorPage } from "@/lib/session";
import { ListView } from "@/components/ListView";

export default async function TriviaSetsPage() {
  await requireEditorPage();
  const rows = await listSetRows();
  const def = contentTypes["trivia-sets"];
  return <ListView type="trivia-sets" label={def.label} singular={def.singular} rows={rows} basePath="/trivia" />;
}
