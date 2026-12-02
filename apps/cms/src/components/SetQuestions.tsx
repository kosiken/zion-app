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
    <section style={{ marginTop: 28 }}>
      <header className="page-head">
        <div>
          <h2>Questions</h2>
          <p className="muted">
            {rows.length} total · {rows.filter((r) => r.published).length} published
          </p>
        </div>
        <Link href={`/trivia/${setId}/questions/new`} className="btn gold">+ Add question</Link>
      </header>
      {message && <p className="notice" role="status" style={{ marginBottom: 14 }}>{message}</p>}
      {rows.length === 0 ? (
        <div className="card empty">No questions in this set yet.</div>
      ) : (
        <div className="rows">
          {rows.map((r) => (
            <div key={r.id} className="row static">
              <Link href={`/trivia/${setId}/questions/${r.id}`} className="row-main" style={{ color: "inherit", textDecoration: "none" }}>
                <div className="row-title">{r.title || "(untitled)"}</div>
                <div className="muted small">{r.subtitle}</div>
              </Link>
              <span className="muted small" style={{ textTransform: "capitalize" }}>{r.column}</span>
              <span className={`pill ${r.published ? "live" : ""}`}>{r.published ? "Published" : "Draft"}</span>
              <button className="btn" disabled={pending} onClick={() => run(() => setPublished("trivia", r.id, !r.published))}>
                {r.published ? "Unpublish" : "Publish"}
              </button>
              <Link href={`/trivia/${setId}/questions/${r.id}`} className="btn">Edit</Link>
              <button
                className="btn danger"
                disabled={pending}
                onClick={() => {
                  if (confirm("Delete this question? This can't be undone.")) run(() => deleteQuestion(r.id));
                }}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
