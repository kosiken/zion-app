"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveContent } from "@/app/actions";
import type { SetOption } from "@/lib/data";
import { contentTypes, validate, type FieldDef, type FormValues, type TypeKey } from "@/lib/content";

export function EditorForm({
  type,
  id,
  initial,
  sets,
}: {
  type: TypeKey;
  id: string | null;
  initial: FormValues;
  sets: SetOption[];
}) {
  const [values, setValues] = useState<FormValues>(initial);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const set = (name: string, value: FormValues[string]) => setValues((v) => ({ ...v, [name]: value }));
  const options = (values.options as string[] | undefined) ?? [];

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const checked = validate(type, values);
    if (!checked.ok) {
      setMessage(checked.error);
      return;
    }
    startTransition(async () => {
      const result = await saveContent(type, id, values);
      if (!result.ok) {
        setMessage(result.error);
        return;
      }
      setMessage(result.message);
      if (type === "trivia") router.push(`/trivia/${String(values.setId)}`);
      else if (!id && result.id) router.replace(`/trivia/${result.id}`);
      else router.refresh();
    });
  }

  function label(f: FieldDef) {
    return (
      <span className="field-label">
        {f.label}
        {f.required && <span className="req"> *</span>}
      </span>
    );
  }

  function field(f: FieldDef) {
    switch (f.kind) {
      case "textarea":
        return (
          <label key={f.name} className="field">
            {label(f)}
            <textarea rows={3} value={String(values[f.name] ?? "")} onChange={(e) => set(f.name, e.target.value)} />
          </label>
        );
      case "options":
        return (
          <div key={f.name} className="grid2">
            {options.map((option, i) => (
              <label key={i} className="field">
                <span className="field-label">Answer {i + 1}<span className="req"> *</span></span>
                <input value={option} onChange={(e) => set("options", options.map((o, j) => (j === i ? e.target.value : o)))} />
              </label>
            ))}
          </div>
        );
      case "answer":
        return (
          <label key={f.name} className="field">
            {label(f)}
            <select value={Number(values.answer)} onChange={(e) => set("answer", Number(e.target.value))}>
              {options.map((o, i) => (
                <option key={i} value={i}>Answer {i + 1}{o ? ` — ${o}` : ""}</option>
              ))}
            </select>
          </label>
        );
      case "set":
        return (
          <label key={f.name} className="field">
            {label(f)}
            <select value={String(values[f.name] ?? "")} onChange={(e) => set(f.name, e.target.value)}>
              <option value="">Choose a set…</option>
              {sets.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
            {sets.length === 0 && <span className="help">Create a trivia set first.</span>}
          </label>
        );
      case "number":
        return (
          <label key={f.name} className="field">
            {label(f)}
            <input
              type="number"
              step={1}
              value={Number.isFinite(values[f.name]) ? String(values[f.name]) : ""}
              onChange={(e) => set(f.name, e.target.value === "" ? Number.NaN : Number(e.target.value))}
            />
            {f.hint && <span className="help">{f.hint}</span>}
          </label>
        );
      case "checkbox":
        return (
          <div key={f.name} className="field">
            <label className="check">
              <input type="checkbox" checked={values[f.name] === true} onChange={(e) => set(f.name, e.target.checked)} />
              {f.label}
            </label>
            {f.hint && <span className="help">{f.hint}</span>}
          </div>
        );
      case "difficulty":
        return (
          <label key={f.name} className="field">
            {label(f)}
            <select value={String(values.difficulty)} onChange={(e) => set("difficulty", e.target.value)}>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
        );
      default:
        return (
          <label key={f.name} className="field">
            {label(f)}
            <input type="text" value={String(values[f.name] ?? "")} placeholder={f.hint} onChange={(e) => set(f.name, e.target.value)} />
          </label>
        );
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="card form">
        {contentTypes[type].fields.map(field)}
        <label className="check">
          <input type="checkbox" checked={values.published === true} onChange={(e) => set("published", e.target.checked)} />
          Publish in the app
        </label>
      </div>
      {message && <p className="notice" role="status" style={{ marginTop: 14 }}>{message}</p>}
      <div className="actions">
        <button className="btn gold" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      </div>
    </form>
  );
}
