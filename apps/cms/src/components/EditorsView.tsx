"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelInvite, changeRole, inviteEditor } from "@/app/editor-actions";
import type { EditorRow, InviteRow } from "@/lib/editors";
import type { Role } from "@/lib/roles";

function formatDate(value: string | null): string {
  if (!value) return "Never";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Never" : date.toLocaleString();
}

export function EditorsView({ rows, invites, myUid }: { rows: EditorRow[]; invites: InviteRow[]; myUid: string }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("editor");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const run = (action: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    startTransition(async () => {
      const result = await action();
      setMessage(result.ok ? (result.message ?? "") : (result.error ?? "Something went wrong."));
      router.refresh();
    });

  function invite(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await inviteEditor({ email, role });
      if (!result.ok) {
        setMessage(result.error);
        return;
      }
      setMessage(result.message);
      setEmail("");
      router.refresh();
    });
  }

  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <h1 className="mb-1 font-display text-title-sm text-primary">Editors</h1>
      <p className="mb-4 text-sm text-secondary">Owners can invite people by their Google email and manage access. Editors can manage content.</p>

      <form onSubmit={invite} className="mb-4 flex flex-wrap items-end gap-2">
        <label className="block min-w-60 flex-1 text-sm">
          Google email
          <input className="input mt-1" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="block text-sm">
          Role
          <select className="input mt-1 w-auto" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            <option value="editor">Editor</option>
            <option value="owner">Owner</option>
          </select>
        </label>
        <button className="btn" disabled={pending}>Invite</button>
      </form>

      {message && <p className="mb-2 text-sm text-secondary" role="status">{message}</p>}

      <ul className="divide-y divide-border">
        {rows.map((r) => {
          const me = r.uid === myUid;
          return (
            <li key={r.uid} className="flex flex-wrap items-center justify-between gap-3 py-2">
              <div className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{r.email}{me && " (you)"}</span>
                <span className="block text-xs text-muted">Last sign-in: {formatDate(r.lastSignIn)}</span>
              </div>
              <select
                className="input w-auto text-xs"
                value={r.role}
                disabled={pending || me}
                onChange={(e) => {
                  const next = e.target.value as Role;
                  run(() => changeRole({ uid: r.uid, role: next }));
                }}
              >
                <option value="editor">Editor</option>
                <option value="owner">Owner</option>
              </select>
              <button
                className="btn-secondary text-xs"
                disabled={pending || me}
                onClick={() => {
                  if (confirm(`Remove CMS access for ${r.email}?`)) run(() => changeRole({ uid: r.uid, role: "none" }));
                }}
              >
                Remove
              </button>
            </li>
          );
        })}
        {invites.map((i) => (
          <li key={`invite:${i.email}`} className="flex flex-wrap items-center justify-between gap-3 py-2">
            <div className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{i.email}</span>
              <span className="block text-xs text-muted">
                Invited {formatDate(i.createdAt)}{i.invitedBy && ` by ${i.invitedBy}`}
              </span>
            </div>
            <span className="rounded-pill border border-border bg-surface-raised px-2 py-0.5 font-medium text-xs text-secondary">Pending</span>
            <span className="text-xs text-secondary">{i.role === "owner" ? "Owner" : "Editor"}</span>
            <button
              className="btn-secondary text-xs"
              disabled={pending}
              onClick={() => {
                if (confirm(`Cancel the invite for ${i.email}?`)) run(() => cancelInvite(i.email));
              }}
            >
              Cancel invite
            </button>
          </li>
        ))}
        {rows.length === 0 && invites.length === 0 && <li className="py-6 text-center text-sm text-muted">No editors yet.</li>}
      </ul>
    </section>
  );
}
