"use client";
// Editor for one item of a simple content type (the `Editor` in admin/src/pages/Collection.jsx).
import { useState } from "react";
import type { DocumentData } from "firebase/firestore";
import { remove, save } from "@/lib/firebase-client";
import { Field, StatusPill, validate, type FieldDef } from "@/components/admin-ui";
import type { SchemaName } from "@/lib/schemas";

/** An item keyed by field name, as the generic editor sees it. */
export interface CollectionItem {
  id?: string;
  published?: boolean;
  date?: string;
  title?: string;
  image?: string;
  thumb?: string;
  [key: string]: unknown;
}

export interface LooseSchema {
  collection: SchemaName;
  title: string;
  singular: string;
  intro: string;
  sortBy: string;
  fields: readonly FieldDef[];
  listLine: (x: CollectionItem) => string;
}

export function CollectionEditor({
  schema,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  schema: LooseSchema;
  initial: CollectionItem;
  onClose: () => void;
  onSaved: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [data, setData] = useState<CollectionItem>(initial);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false); // show errors only after a publish attempt
  const set = (k: string, v: string) => setData((d) => ({ ...d, [k]: v }));
  const errors = validate(schema.fields, data);

  const submit = async (publish: boolean) => {
    if (publish) setTried(true);
    if (publish && Object.keys(errors).length) return onError("Fill in the highlighted fields first.");
    setBusy(true);
    try {
      const payload: DocumentData = {};
      for (const f of schema.fields) payload[f.key] = String(data[f.key] ?? "").trim();
      payload.published = publish;
      await save(schema.collection, initial.id, payload);
      onSaved(publish ? `Published — it's live in the app.` : "Saved as draft (not visible in the app).");
    } catch {
      onError("Couldn't save. Check your connection and try again.");
    }
    setBusy(false);
  };

  const del = async () => {
    if (!initial.id) return onClose();
    if (!confirm(`Delete this ${schema.singular}? This can't be undone.`)) return;
    setBusy(true);
    try {
      await remove(schema.collection, initial.id);
      onSaved("Deleted.");
    } catch {
      onError("Couldn't delete.");
      setBusy(false);
    }
  };

  return (
    <section>
      <header className="page-head">
        <div>
          <button className="link" onClick={onClose}>← {schema.title}</button>
          <h1>{initial.id ? `Edit ${schema.singular}` : `New ${schema.singular}`}</h1>
        </div>
        <StatusPill item={data} />
      </header>
      <div className="card form">
        {schema.fields.map((f) => (
          <Field key={f.key} field={f} value={data[f.key]} onChange={(v) => set(f.key, v)} error={tried ? errors[f.key] : undefined} />
        ))}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {data.image && /^https?:/.test(data.image) && <img className="img-preview" src={data.image} alt="" />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {data.thumb && /^https?:/.test(data.thumb) && <img className="img-preview" src={data.thumb} alt="" />}
      </div>
      <div className="actions">
        <button className="btn gold" disabled={busy} onClick={() => submit(true)}>{initial.published ? "Update live" : "Publish"}</button>
        <button className="btn" disabled={busy} onClick={() => submit(false)}>{initial.published ? "Unpublish (move to drafts)" : "Save draft"}</button>
        <span className="spacer" />
        {initial.id && <button className="btn danger" disabled={busy} onClick={del}>Delete</button>}
      </div>
    </section>
  );
}
