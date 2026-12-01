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
  /** Where item links point, e.g. "/trivia". */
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

  const filters: Filter[] = ["all", "published", "draft"];
  const filterLabel: Record<Filter, string> = { all: "All", published: "Published", draft: "Drafts" };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{label}</h1>
          <p className="muted">
            {visible.length} shown · {rows.length} total · {rows.filter((r) => r.published).length} published
          </p>
        </div>
        <div className="actions" style={{ margin: 0 }}>
          {type === "trivia-sets" && (
            <button
              className="btn"
              disabled={pending}
              onClick={() => {
                if (confirm("Import missing starter questions as unpublished drafts? Existing questions stay unchanged.")) run(importStarterBank);
              }}
            >
              Import starter bank
            </button>
          )}
          <Link href={`${basePath}/new`} className="btn gold">+ New {singular}</Link>
        </div>
      </header>
      <div className="inline" style={{ marginBottom: 14, flexWrap: "wrap" }}>
        <div className="tabs" style={{ marginBottom: 0 }}>
          {filters.map((f) => (
            <button key={f} className={`tab ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)}>{filterLabel[f]}</button>
          ))}
        </div>
        <span className="spacer" />
        <input className="search" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {message && <p className="notice" role="status" style={{ marginBottom: 14 }}>{message}</p>}
      {visible.length === 0 ? (
        <div className="card empty">Nothing here yet.</div>
      ) : (
        <div className="rows">
          {visible.map((r) => (
            <div key={r.id} className="row static">
              <Link href={`${basePath}/${r.id}`} className="row-main" style={{ color: "inherit", textDecoration: "none" }}>
                <div className="row-title">{r.title || "(untitled)"}</div>
                <div className="muted small">{r.subtitle}</div>
              </Link>
              {r.column !== undefined && <span className="muted small">{r.column}</span>}
              {r.badge !== undefined && <span className="pill">{r.badge}</span>}
              <span className={`pill ${r.published ? "live" : ""}`}>{r.published ? "Published" : "Draft"}</span>
              <button className="btn" disabled={pending} onClick={() => run(() => setPublished(type, r.id, !r.published))}>
                {r.published ? "Unpublish" : "Publish"}
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
