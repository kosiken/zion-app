import Link from "next/link";
import { notFound } from "next/navigation";
import { contentTypes, emptyValues, ID_PATTERN, isGenericTypeKey } from "@/lib/content";
import { loadValues } from "@/lib/data";
import { requireEditorPage } from "@/lib/session";
import { EditorForm } from "@/components/EditorForm";

export default async function EditPage({ params }: { params: Promise<{ type: string; id: string }> }) {
  const { type, id } = await params;
  if (!isGenericTypeKey(type) || !ID_PATTERN.test(id)) notFound();
  await requireEditorPage();
  const isNew = id === "new";
  const values = isNew ? emptyValues(type) : await loadValues(type, id);
  if (!values) notFound();
  const def = contentTypes[type];
  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <Link href={`/${type}`} className="text-sm text-secondary hover:text-accent hover:underline">← {def.label}</Link>
      <h1 className="mb-4 mt-1 font-display text-title-sm text-primary">{isNew ? `New ${def.singular}` : `Edit ${def.singular}`}</h1>
      <EditorForm type={type} id={isNew ? null : id} initial={values} sets={[]} />
    </section>
  );
}
