"use client";
// Generic list + editor for a simple content type (port of admin/src/pages/Collection.jsx).
import { useEffect, useMemo, useState } from "react";
import { list } from "@/lib/firebase-client";
import { StatusPill, Toast, useToast } from "@/components/admin-ui";
import { todayKey } from "@/lib/dates";
import { SCHEMAS, type SchemaName } from "@/lib/schemas";
import { CollectionEditor, type CollectionItem, type LooseSchema } from "@/components/CollectionEditor";

type Filter = "all" | "published" | "drafts";
const FILTERS: Filter[] = ["all", "published", "drafts"];

export function CollectionPage({ name }: { name: SchemaName }) {
  // Field access is by string key, so the page works on a loose view of the typed schema.
  const schema = SCHEMAS[name] as unknown as LooseSchema;
  const [items, setItems] = useState<CollectionItem[] | null>(null);
  const [editing, setEditing] = useState<CollectionItem | null>(null); // item object, or {} for new
  const [filter, setFilter] = useState<Filter>("all");
  const [toast, show] = useToast();

  const load = async () => {
    try {
      setItems((await list(schema.collection)).map((x): CollectionItem => ({ ...x })));
    } catch {
      setItems([]);
      show("Couldn't load — check your connection.", "error");
    }
  };
  useEffect(() => {
    setItems(null);
    setEditing(null);
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schema.collection]);

  const sorted = useMemo(() => {
    const all = [...(items || [])].sort((a, b) => String(b[schema.sortBy] || "").localeCompare(String(a[schema.sortBy] || "")));
    if (filter === "published") return all.filter((x) => x.published);
    if (filter === "drafts") return all.filter((x) => !x.published);
    return all;
  }, [items, filter, schema.sortBy]);

  const blank = (): CollectionItem =>
    Object.fromEntries(schema.fields.map((f) => [f.key, f.type === "date" && f.required ? todayKey() : f.default || ""]));

  if (editing) {
    return (
      <>
        <CollectionEditor
          schema={schema}
          initial={editing.id ? editing : { ...blank(), ...editing }}
          onClose={() => setEditing(null)}
          onSaved={(msg) => { show(msg); setEditing(null); void load(); }}
          onError={(msg) => show(msg, "error")}
        />
        <Toast toast={toast} />
      </>
    );
  }

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>{schema.title}</h1>
          <p className="muted">{schema.intro}</p>
        </div>
        <button className="btn gold" onClick={() => setEditing({})}>+ New {schema.singular}</button>
      </header>

      <div className="tabs">
        {FILTERS.map((f) => (
          <button key={f} className={`tab ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)}>{f[0].toUpperCase() + f.slice(1)}</button>
        ))}
      </div>

      {items === null ? (
        <p className="muted">Loading…</p>
      ) : sorted.length === 0 ? (
        <div className="card empty">Nothing here yet. Tap <b>+ New {schema.singular}</b> to add one.</div>
      ) : (
        <div className="rows">
          {sorted.map((x) => (
            <button key={x.id} className="row" onClick={() => setEditing(x)}>
              <div className="row-main">
                <div className="row-title">{x.title || "(untitled)"}</div>
                <div className="muted small">{schema.listLine(x)}</div>
              </div>
              <StatusPill item={x} />
            </button>
          ))}
        </div>
      )}
      <Toast toast={toast} />
    </section>
  );
}
