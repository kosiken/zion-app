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
      else if (!id && result.id) router.replace(`/${type === "trivia-sets" ? "trivia" : type}/${result.id}`);
      else router.refresh();
    });
  }

  function field(f: FieldDef) {
    const label = `${f.label}${f.required ? "" : " (optional)"}`;
    switch (f.kind) {
      case "textarea":
        return (
          <label key={f.name} className="block text-sm">
            {label}
            <textarea className="input mt-1" rows={f.name === "body" ? 8 : 3} value={String(values[f.name] ?? "")} onChange={(e) => set(f.name, e.target.value)} />
          </label>
        );
      case "options":
        return (
          <div key={f.name} className="grid gap-2 sm:grid-cols-2">
            {options.map((option, i) => (
              <label key={i} className="block text-sm">
                Answer {i + 1}
                <input className="input mt-1" value={option} onChange={(e) => set("options", options.map((o, j) => (j === i ? e.target.value : o)))} />
              </label>
            ))}
          </div>
        );
      case "answer":
        return (
          <label key={f.name} className="block text-sm">
            {label}
            <select className="input mt-1" value={Number(values.answer)} onChange={(e) => set("answer", Number(e.target.value))}>
              {options.map((o, i) => (
                <option key={i} value={i}>Answer {i + 1}{o ? ` — ${o}` : ""}</option>
              ))}
            </select>
          </label>
        );
      case "set":
        return (
          <label key={f.name} className="block text-sm">
            {label}
            <select className="input mt-1" value={String(values[f.name] ?? "")} onChange={(e) => set(f.name, e.target.value)}>
              <option value="">Choose a set…</option>
              {sets.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
            {sets.length === 0 && <span className="mt-1 block text-xs text-muted">Create a trivia set first.</span>}
          </label>
        );
      case "number":
        return (
          <label key={f.name} className="block text-sm">
            {label}
            <input
              className="input mt-1"
              type="number"
              step={1}
              value={Number.isFinite(values[f.name]) ? String(values[f.name]) : ""}
              onChange={(e) => set(f.name, e.target.value === "" ? Number.NaN : Number(e.target.value))}
            />
            {f.hint && <span className="mt-1 block text-xs text-muted">{f.hint}</span>}
          </label>
        );
      case "checkbox":
        return (
          <label key={f.name} className="block text-sm">
            <span className="flex items-center gap-2">
              <input type="checkbox" checked={values[f.name] === true} onChange={(e) => set(f.name, e.target.checked)} />
              {f.label}
            </span>
            {f.hint && <span className="mt-1 block text-xs text-muted">{f.hint}</span>}
          </label>
        );
      case "difficulty":
        return (
          <label key={f.name} className="block text-sm">
            {label}
            <select className="input mt-1" value={String(values.difficulty)} onChange={(e) => set("difficulty", e.target.value)}>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
        );
      default:
        return (
          <label key={f.name} className="block text-sm">
            {label}
            <input
              className="input mt-1"
              type={f.kind === "url" ? "url" : f.kind === "text" ? "text" : "date"}
              value={String(values[f.name] ?? "")}
              placeholder={f.hint}
              onChange={(e) => set(f.name, e.target.value)}
            />
            {f.hint && f.kind !== "text" && <span className="mt-1 block text-xs text-muted">{f.hint}</span>}
          </label>
        );
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {contentTypes[type].fields.map(field)}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={values.published === true} onChange={(e) => set("published", e.target.checked)} />
        Publish in the app
      </label>
      {message && <p className="text-sm text-secondary" role="status">{message}</p>}
      <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
    </form>
  );
}
