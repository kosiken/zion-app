import Link from "next/link";
import { notFound } from "next/navigation";
import { emptyValues, ID_PATTERN } from "@/lib/content";
import { listSetOptions, loadValues } from "@/lib/data";
import { requireEditorPage } from "@/lib/session";
import { EditorForm } from "@/components/EditorForm";

export default async function QuestionPage({ params }: { params: Promise<{ setId: string; id: string }> }) {
  const { setId, id } = await params;
  if (!ID_PATTERN.test(setId) || !ID_PATTERN.test(id)) notFound();
  await requireEditorPage();
  const isNew = id === "new";
  const [values, sets] = await Promise.all([
    isNew ? { ...emptyValues("trivia"), setId } : loadValues("trivia", id),
    listSetOptions(),
  ]);
  if (!values) notFound();
  const set = sets.find((s) => s.id === setId);
  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <Link href={`/trivia/${setId}`} className="text-sm text-secondary hover:text-accent hover:underline">← {set?.label ?? "Trivia set"}</Link>
      <h1 className="mb-4 mt-1 font-display text-title-sm text-primary">{isNew ? "New question" : "Edit question"}</h1>
      <EditorForm type="trivia" id={isNew ? null : id} initial={values} sets={sets} />
    </section>
  );
}
