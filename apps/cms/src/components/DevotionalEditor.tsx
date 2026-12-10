"use client";
import { useState } from "react";
import type { Devotional } from "@zion/models";
import { remove, save, type WithId } from "@/lib/firebase-client";
import { niceDate, todayKey, words } from "@/lib/dates";
import { Field, StatusPill, validate, type FieldDef } from "@/components/admin-ui";
import DevotionalPreview from "@/components/DevotionalPreview";

const FIELDS = [
  { key: "title", label: "Title", type: "text", required: true, max: 70, help: "Shows in big type. Over ~50 characters wraps onto 3 lines on Home." },
  { key: "verse", label: "Anchor verse (the words)", type: "textarea", rows: 2, required: true, max: 240 },
  { key: "reference", label: "Reference", type: "text", required: true, max: 40, placeholder: "e.g. Jeremiah 1:5 (KJV)" },
  { key: "body", label: "Devotional", type: "textarea", rows: 14, required: true, help: "Leave an empty line between paragraphs. Any length works — the app scrolls." },
  { key: "confession", label: "Confession", type: "textarea", rows: 3, required: true },
  { key: "prayer", label: "Prayer", type: "textarea", rows: 3, required: true },
] as const satisfies readonly FieldDef[];

type TextKey = (typeof FIELDS)[number]["key"];

/** What the editor opens with: an existing devotional, or just a date for a new one. */
export type DevotionalDraft = Partial<WithId<Devotional>> & { date: Devotional["date"] };

type EditorData = Record<TextKey, string> & { date: string };

export default function DevotionalEditor({
  initial,
  taken,
  onClose,
  onSaved,
  onError,
}: {
  initial: DevotionalDraft;
  taken: Record<string, WithId<Devotional>>;
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [data, setData] = useState<EditorData>({
    title: initial.title ?? "",
    verse: initial.verse ?? "",
    reference: initial.reference ?? "",
    body: initial.body ?? "",
    confession: initial.confession ?? "",
    prayer: initial.prayer ?? "",
    date: initial.date,
  });
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false); // show errors only after a publish attempt
  const set = (k: keyof EditorData, v: string) => setData((d) => ({ ...d, [k]: v }));
  const errors = validate(FIELDS, data);
  const clash = data.date && taken[data.date] && taken[data.date].id !== initial.id ? taken[data.date] : null;
  const mins = Math.max(1, Math.ceil(words(data.verse, data.body, data.confession, data.prayer) / 200));

  const submit = async (publish: boolean) => {
    if (publish) setTried(true);
    if (publish && Object.keys(errors).length) return onError("Fill in the highlighted fields first.");
    if (clash && !confirm(`${niceDate(data.date)} already has "${clash.title}". Replace it?`)) return;
    setBusy(true);
    try {
      const payload: Record<string, string | boolean> & { date: string; body: string } = { date: data.date || "", body: "" };
      for (const f of FIELDS) payload[f.key] = (data[f.key] || "").trim();
      payload.body = payload.body.replace(/\n{3,}/g, "\n\n");
      payload.published = publish;
      // Dated devotionals use the date as their id (one per day).
      const newId = payload.date || (initial.id && !initial.date ? initial.id : undefined);
      await save("devotionals", newId, payload);
      if (initial.id && initial.id !== newId) await remove("devotionals", initial.id);
      onSaved(publish ? (payload.date > todayKey() ? `Scheduled for ${niceDate(payload.date)}.` : "Published — it's live in the app.") : "Saved as draft (not visible in the app).");
    } catch {
      onError("Couldn't save. Check your connection and try again.");
    }
    setBusy(false);
  };

  const del = async () => {
    if (!initial.id || !confirm("Delete this devotional? This can't be undone.")) return;
    setBusy(true);
    try {
      await remove("devotionals", initial.id);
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
          <button className="link" onClick={onClose}>← Dear Christlike</button>
          <h1>{initial.id ? "Edit devotional" : "New devotional"}</h1>
        </div>
        <StatusPill item={{ published: initial.published, date: data.date, id: initial.id }} />
      </header>

      <div className="split">
        <div>
          <div className="card form">
            <label className="field">
              <span className="field-label">Date</span>
              <div className="inline">
                <input type="date" value={data.date || ""} onChange={(e) => set("date", e.target.value)} disabled={!data.date && !!initial.id && !initial.date} />
                <label className="check"><input type="checkbox" checked={!data.date} onChange={(e) => set("date", e.target.checked ? "" : todayKey())} /> Evergreen (no date)</label>
              </div>
              {clash && <span className="err">This date already has “{clash.title}”. Saving will replace it.</span>}
            </label>
            {FIELDS.map((f) => (
              <Field key={f.key} field={f} value={data[f.key]} onChange={(v) => set(f.key, v)} error={tried ? errors[f.key] : undefined} />
            ))}
            <p className="muted small">{words(data.body)} words · about {mins} min read</p>
          </div>
          <div className="actions">
            <button className="btn gold" disabled={busy} onClick={() => submit(true)}>{data.date > todayKey() ? "Schedule" : initial.published ? "Update live" : "Publish"}</button>
            <button className="btn" disabled={busy} onClick={() => submit(false)}>{initial.published ? "Unpublish" : "Save draft"}</button>
            <span className="spacer" />
            {initial.id && <button className="btn danger" disabled={busy} onClick={del}>Delete</button>}
          </div>
        </div>
        <DevotionalPreview d={data} mins={mins} />
      </div>
    </section>
  );
}
