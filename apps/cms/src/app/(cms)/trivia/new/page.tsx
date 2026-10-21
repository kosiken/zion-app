import Link from "next/link";
import { emptyValues } from "@/lib/content";
import { requireEditorPage } from "@/lib/session";
import { EditorForm } from "@/components/EditorForm";

export default async function NewSetPage() {
  await requireEditorPage();
  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <Link href="/trivia" className="text-sm text-secondary hover:text-accent hover:underline">← Trivia</Link>
      <h1 className="mb-4 mt-1 font-display text-title-sm text-primary">New set</h1>
      <EditorForm type="trivia-sets" id={null} initial={emptyValues("trivia-sets")} sets={[]} />
    </section>
  );
}
