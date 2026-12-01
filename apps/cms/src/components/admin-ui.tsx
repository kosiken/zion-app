"use client";
// Shared form + status UI from the original Zion Admin (admin/src/ui.jsx), typed.
import { useRef, useState } from "react";
import { todayKey } from "@/lib/dates";

export type FieldType = "text" | "textarea" | "select" | "url" | "date" | "number";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** Max characters (shows a live counter). */
  max?: number;
  rows?: number;
  options?: readonly string[];
  default?: string;
  placeholder?: string;
  help?: string;
}

export type FormData = Record<string, unknown>;
export type FieldErrors = Record<string, string>;

export function validate(fields: readonly FieldDef[], data: FormData): FieldErrors {
  const e: FieldErrors = {};
  for (const f of fields) {
    const v = String(data[f.key] ?? "").trim();
    if (f.required && !v) e[f.key] = "Required";
    else if (f.max && v.length > f.max) e[f.key] = `Keep it under ${f.max} characters (now ${v.length})`;
    else if (f.type === "url" && v && !/^https?:\/\/\S+$/.test(v)) e[f.key] = "Should start with https://";
  }
  return e;
}

export function Field({
  field: f,
  value,
  onChange,
  error,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (value: string) => void;
  error?: string;
}) {
  const v = value == null ? "" : String(value);
  const common = {
    value: v,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(e.target.value),
    placeholder: f.placeholder || "",
  };
  return (
    <label className={`field ${error ? "has-error" : ""}`}>
      <span className="field-label">
        {f.label}
        {f.required && <span className="req"> *</span>}
        {f.max && <span className="count">{v.length}/{f.max}</span>}
      </span>
      {f.type === "textarea" ? (
        <textarea rows={f.rows || 4} {...common} />
      ) : f.type === "select" ? (
        <select {...common}>
          {(f.options ?? []).map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : (
        <input type={f.type === "url" ? "url" : f.type === "date" ? "date" : f.type === "number" ? "number" : "text"} {...common} />
      )}
      {error ? <span className="err">{error}</span> : f.help ? <span className="help">{f.help}</span> : null}
    </label>
  );
}

export function StatusPill({ item }: { item: { id?: string; published?: boolean; date?: string } | null | undefined }) {
  if (!item?.id) return <span className="pill">New</span>;
  const future = !!item.date && item.date > todayKey();
  if (!item.published) return <span className="pill">Draft</span>;
  if (future) return <span className="pill sched">Scheduled</span>;
  return <span className="pill live">Live</span>;
}

export type ToastKind = "ok" | "error";
export interface ToastState {
  text: string;
  kind: ToastKind;
}

export function useToast(): [ToastState | null, (text: string, kind?: ToastKind) => void] {
  const [toast, setToast] = useState<ToastState | null>(null);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = (text: string, kind: ToastKind = "ok") => {
    clearTimeout(t.current);
    setToast({ text, kind });
    t.current = setTimeout(() => setToast(null), 3500);
  };
  return [toast, show];
}

export function Toast({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;
  return <div className={`toast ${toast.kind}`}>{toast.text}</div>;
}
