"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { importStarterBank, setPublished } from "@/app/actions";
import type { TypeKey } from "@/lib/content";
import type { Row } from "@/lib/data";

type Filter = "all" | "published" | "draft";

export function ListView({
  type,
  label,
  singular,
  rows,
  basePath,
}: {
  type: TypeKey;
  label: string;
  singular: string;
  rows: Row[];
  /** Where item links point, e.g. "/updates" or "/trivia". */
  basePath: string;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (filter === "all" || (filter === "published") === r.published) &&
        (!term || r.title.toLowerCase().includes(term) || r.subtitle.toLowerCase().includes(term)),
    );
  }, [rows, search, filter]);

  const run = (action: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    startTransition(async () => {
      const result = await action();
      setMessage(result.ok ? (result.message ?? "") : (result.error ?? "Something went wrong."));
      router.refresh();
    });

  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-title-sm text-primary">{label}</h1>
        <div className="flex gap-2">
          {type === "trivia-sets" && (
            <button
              className="btn-secondary"
              disabled={pending}
              onClick={() => {
                if (confirm("Import missing starter questions as unpublished drafts? Existing questions stay unchanged.")) run(importStarterBank);
              }}
            >
              Import starter bank
            </button>
          )}
          <Link href={`${basePath}/new`} className="btn">New {singular}</Link>
        </div>
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <input className="input max-w-(--container-xs)" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
          <option value="all">All</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
        </select>
      </div>
      <p className="mb-2 text-sm text-secondary">
        {visible.length} shown · {rows.length} total · {rows.filter((r) => r.published).length} published
      </p>
      {message && <p className="mb-2 text-sm text-secondary" role="status">{message}</p>}
      <ul className="divide-y divide-border">
        {visible.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 py-2">
            <Link href={`${basePath}/${r.id}`} className="min-w-0 flex-1 hover:underline">
              <span className="block truncate text-sm font-medium">{r.title || "(untitled)"}</span>
              <span className="block text-xs text-muted">{r.subtitle || (type === "devotionals" ? "Evergreen" : "")}</span>
            </Link>
            {r.column !== undefined && <span className="hidden shrink-0 text-xs text-secondary sm:block">{r.column}</span>}
            {r.badge !== undefined && (
              <span className="rounded-pill border border-border bg-surface-raised px-2 py-0.5 font-medium text-xs text-secondary">{r.badge}</span>
            )}
            <span className={`rounded-pill px-2 py-0.5 font-medium text-xs ${r.published ? "border border-success/40 bg-success/15 text-success" : "border border-border bg-surface-raised text-secondary"}`}>
              {r.published ? "Published" : "Draft"}
            </span>
            <button className="btn-secondary text-xs" disabled={pending} onClick={() => run(() => setPublished(type, r.id, !r.published))}>
              {r.published ? "Unpublish" : "Publish"}
            </button>
          </li>
        ))}
        {visible.length === 0 && <li className="py-6 text-center text-sm text-muted">Nothing here yet.</li>}
      </ul>
    </section>
  );
}
