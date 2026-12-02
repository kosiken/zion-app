import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ID_PATTERN } from "@/lib/content";
import { listSetQuestions, loadValues, questionSetId } from "@/lib/data";
import { requireAdminPage } from "@/lib/session";
import { EditorForm } from "@/components/EditorForm";
import { SetQuestions } from "@/components/SetQuestions";

export default async function SetPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  if (!ID_PATTERN.test(setId)) notFound();
  await requireAdminPage();
  const [values, questions] = await Promise.all([loadValues("trivia-sets", setId), listSetQuestions(setId)]);
  if (!values) {
    // Old /trivia/<questionId> links: send them to the question inside its set.
    const owner = await questionSetId(setId);
    if (owner && ID_PATTERN.test(owner)) redirect(`/trivia/${owner}/questions/${setId}`);
    notFound();
  }
  return (
    <>
      <header className="page-head">
        <div>
          <Link href="/trivia" className="link">← Trivia</Link>
          <h1>{String(values.title) || "Edit set"}</h1>
          <p className="muted">Edit the set, then manage its questions below.</p>
        </div>
      </header>
      <EditorForm type="trivia-sets" id={setId} initial={values} sets={[]} />
      <SetQuestions setId={setId} rows={questions} />
    </>
  );
}
