import { notFound } from "next/navigation";
import { contentTypes, isGenericTypeKey } from "@/lib/content";
import { listRows } from "@/lib/data";
import { requireEditorPage } from "@/lib/session";
import { ListView } from "@/components/ListView";

export default async function ListPage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  if (!isGenericTypeKey(type)) notFound();
  await requireEditorPage();
  const rows = await listRows(type);
  const def = contentTypes[type];
  return <ListView type={type} label={def.label} singular={def.singular} rows={rows} basePath={`/${type}`} />;
}
