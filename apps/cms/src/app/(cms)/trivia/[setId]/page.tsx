import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ID_PATTERN } from "@/lib/content";
import { listSetQuestions, loadValues, questionSetId } from "@/lib/data";
import { requireEditorPage } from "@/lib/session";
import { EditorForm } from "@/components/EditorForm";
import { SetQuestions } from "@/components/SetQuestions";

export default async function SetPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  if (!ID_PATTERN.test(setId)) notFound();
  await requireEditorPage();
  const [values, questions] = await Promise.all([loadValues("trivia-sets", setId), listSetQuestions(setId)]);
  if (!values) {
    // Old /trivia/<questionId> links: send them to the question inside its set.
    const owner = await questionSetId(setId);
    if (owner && ID_PATTERN.test(owner)) redirect(`/trivia/${owner}/questions/${setId}`);
    notFound();
  }
  return (
    <div className="space-y-4">
      <section className="rounded-card border border-border bg-surface p-5">
        <Link href="/trivia" className="text-sm text-secondary hover:text-accent hover:underline">← Trivia</Link>
        <h1 className="mb-4 mt-1 font-display text-title-sm text-primary">{String(values.title) || "Edit set"}</h1>
        <EditorForm type="trivia-sets" id={setId} initial={values} sets={[]} />
      </section>
      <SetQuestions setId={setId} rows={questions} />
    </div>
  );
}
