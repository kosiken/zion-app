"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteQuestion, setPublished, type ActionResult } from "@/app/actions";
import type { Row } from "@/lib/data";

export function SetQuestions({ setId, rows }: { setId: string; rows: Row[] }) {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const result = await action();
      setMessage(result.ok ? result.message : result.error);
      router.refresh();
    });

  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-title-sm text-primary">Questions</h2>
        <Link href={`/trivia/${setId}/questions/new`} className="btn">Add question</Link>
      </div>
      <p className="mb-2 text-sm text-secondary">
        {rows.length} total · {rows.filter((r) => r.published).length} published
      </p>
      {message && <p className="mb-2 text-sm text-secondary" role="status">{message}</p>}
      <ul className="divide-y divide-border">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 py-2">
            <Link href={`/trivia/${setId}/questions/${r.id}`} className="min-w-0 flex-1 hover:underline">
              <span className="block truncate text-sm font-medium">{r.title || "(untitled)"}</span>
              <span className="block text-xs text-muted">{r.subtitle}</span>
            </Link>
            <span className="hidden shrink-0 text-xs capitalize text-secondary sm:block">{r.column}</span>
            <span className={`rounded-pill px-2 py-0.5 font-medium text-xs ${r.published ? "border border-success/40 bg-success/15 text-success" : "border border-border bg-surface-raised text-secondary"}`}>
              {r.published ? "Published" : "Draft"}
            </span>
            <button className="btn-secondary text-xs" disabled={pending} onClick={() => run(() => setPublished("trivia", r.id, !r.published))}>
              {r.published ? "Unpublish" : "Publish"}
            </button>
            <Link href={`/trivia/${setId}/questions/${r.id}`} className="btn-secondary text-xs">Edit</Link>
            <button
              className="btn-secondary text-xs"
              disabled={pending}
              onClick={() => {
                if (confirm("Delete this question? This can't be undone.")) run(() => deleteQuestion(r.id));
              }}
            >
              Remove
            </button>
          </li>
        ))}
        {rows.length === 0 && <li className="py-6 text-center text-sm text-muted">No questions in this set yet.</li>}
      </ul>
    </section>
  );
}
