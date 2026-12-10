import Link from "next/link";
import { emptyValues } from "@/lib/content";
import { requireAdminPage } from "@/lib/session";
import { EditorForm } from "@/components/EditorForm";

export default async function NewSetPage() {
  await requireAdminPage();
  return (
    <>
      <header className="page-head">
        <div>
          <Link href="/trivia" className="link">← Trivia</Link>
          <h1>New set</h1>
          <p className="muted">Sets group questions in the app. Add questions after saving.</p>
        </div>
      </header>
      <EditorForm type="trivia-sets" id={null} initial={emptyValues("trivia-sets")} sets={[]} />
    </>
  );
}
