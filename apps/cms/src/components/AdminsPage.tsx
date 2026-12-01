"use client";
// Who can sign in to the dashboard (port of admin/src/pages/Admins.jsx).
import { useEffect, useState, type FormEvent } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import type { Admin } from "@zion/models";
import { currentEmail, db, emailKey, list, remove, type WithId } from "@/lib/firebase-client";
import { Toast, useToast } from "@/components/admin-ui";

export function AdminsPage() {
  const me = currentEmail();
  const [items, setItems] = useState<WithId<Admin>[] | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [toast, show] = useToast();

  const load = async () => {
    try { setItems(await list("admins")); } catch { setItems([]); show("Couldn't load.", "error"); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, []);

  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const key = emailKey(email);
    if (!/^\S+@\S+\.\S+$/.test(key)) return show("Enter a valid email.", "error");
    try {
      await setDoc(doc(db(), "admins", key), { name: name.trim(), addedBy: me, addedAt: serverTimestamp() });
      setEmail(""); setName("");
      show(`${key} can now sign in to the dashboard.`);
      void load();
    } catch { show("Couldn't add.", "error"); }
  };

  const del = async (x: WithId<Admin>) => {
    if (emailKey(x.id) === emailKey(me)) return show("You can't remove yourself.", "error");
    if (!confirm(`Remove ${x.id} as an admin?`)) return;
    await remove("admins", x.id);
    void load();
  };

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>Admins</h1>
          <p className="muted">
            People who can post to the app. Add their email here, then they create a password with
            “Forgot password” on the sign-in screen (or you create their account in Firebase → Authentication).
          </p>
        </div>
      </header>
      <form className="card form inline-form" onSubmit={add}>
        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="Name (optional)" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn gold">Add admin</button>
      </form>
      {items === null ? <p className="muted">Loading…</p> : (
        <div className="rows">
          {items.map((x) => (
            <div key={x.id} className="row static">
              <div className="row-main"><div className="row-title">{x.name || x.id}</div><div className="muted small">{x.id}{emailKey(x.id) === emailKey(me) ? " · you" : ""}</div></div>
              {emailKey(x.id) !== emailKey(me) && <button className="icon-btn" onClick={() => del(x)} title="Remove">✕</button>}
            </div>
          ))}
        </div>
      )}
      <Toast toast={toast} />
    </section>
  );
}
