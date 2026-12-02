"use client";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { Verse } from "@zion/models";
import { list, remove, save, saveMany, type WithId } from "@/lib/firebase-client";
import { Toast, useToast } from "@/components/admin-ui";
import { STARTER_VERSES } from "@/lib/starter-verses";

const TARGET = 40;

// The scripture bank rotates across the app (Home verse, changes every 6
// hours) and in the pop-up notifications through the day.
export default function ScripturesPage() {
  const [items, setItems] = useState<WithId<Verse>[] | null>(null);
  const [text, setText] = useState("");
  const [reference, setReference] = useState("");
  const [bulk, setBulk] = useState("");
  const [showBulk, setShowBulk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [toast, show] = useToast();

  const load = useCallback(async () => {
    try {
      setItems(await list("verses"));
    } catch {
      setItems([]);
      show("Couldn't load — check your connection.", "error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { void load(); }, [load]);

  const live = (items || []).filter((v) => v.published).length;
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...(items || [])]
      .filter((v) => !s || `${v.text} ${v.reference}`.toLowerCase().includes(s))
      .sort((a, b) => String(a.reference).localeCompare(String(b.reference)));
  }, [items, q]);

  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!text.trim() || !reference.trim()) return show("Add both the verse and its reference.", "error");
    setBusy(true);
    try {
      await save("verses", undefined, { text: text.trim(), reference: reference.trim(), published: true });
      setText(""); setReference(""); show("Added to the bank."); void load();
    } catch { show("Couldn't save.", "error"); }
    setBusy(false);
  };

  // Lines like:  The Lord is my shepherd; I shall not want. — Psalm 23:1
  const parseBulk = () =>
    bulk.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
      const m = l.match(/^(.*?)\s*[—–-]{1,2}\s*([1-3]?\s?[A-Za-z][A-Za-z .]+\s\d+:\d+(?:[-–]\d+)?(?:\s*\([A-Z]+\))?)\s*$/);
      return m ? { text: m[1].replace(/^["“]|["”]$/g, "").trim(), reference: m[2].trim() } : null;
    });

  const importBulk = async () => {
    const parsed = parseBulk();
    const bad = parsed.filter((x) => !x).length;
    const good = parsed.filter((x): x is { text: string; reference: string } => x !== null);
    if (!good.length) return show("Couldn't read any lines. Use:  verse text — Book 1:2", "error");
    setBusy(true);
    try {
      await saveMany("verses", good.map((g) => ({ ...g, published: true })));
      setBulk(""); setShowBulk(false);
      show(`Added ${good.length} verses${bad ? ` · ${bad} line(s) skipped` : ""}.`);
      void load();
    } catch { show("Couldn't save.", "error"); }
    setBusy(false);
  };

  const addStarter = async () => {
    const have = new Set((items || []).map((v) => v.reference));
    const fresh = STARTER_VERSES.filter((v) => !have.has(v.reference));
    if (!fresh.length) return show("The starter scriptures are already in the bank.");
    setBusy(true);
    try {
      await saveMany("verses", fresh.map((v) => ({ ...v, published: true })));
      show(`Added ${fresh.length} starter scriptures (KJV).`);
      void load();
    } catch { show("Couldn't save.", "error"); }
    setBusy(false);
  };

  const toggle = async (v: WithId<Verse>) => {
    await save("verses", v.id, { text: v.text, reference: v.reference, published: !v.published });
    void load();
  };
  const del = async (v: WithId<Verse>) => {
    if (!confirm(`Remove ${v.reference} from the bank?`)) return;
    await remove("verses", v.id);
    void load();
  };

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>Scripture bank</h1>
          <p className="muted">
            These verses rotate on the Home screen (a new one every 6 hours) and in the scripture pop-ups through the
            day — never the same one twice in a row. Aim for at least {TARGET}.
          </p>
        </div>
        <div className={`meter ${live >= TARGET ? "ok" : ""}`}>
          <b>{live}</b> live<span className="muted"> / {TARGET} goal</span>
        </div>
      </header>

      <form className="card form inline-form" onSubmit={add}>
        <input placeholder="Verse text" value={text} onChange={(e) => setText(e.target.value)} />
        <input placeholder="Reference, e.g. Psalm 23:1 (KJV)" value={reference} onChange={(e) => setReference(e.target.value)} />
        <button className="btn gold" disabled={busy}>Add</button>
      </form>
      <div className="actions">
        <button className="btn" onClick={() => setShowBulk((v) => !v)}>{showBulk ? "Close bulk add" : "Paste many at once"}</button>
        {live < TARGET && <button className="btn" disabled={busy} onClick={addStarter}>Add {TARGET} starter scriptures (KJV)</button>}
        <span className="spacer" />
        <input className="search" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {showBulk && (
        <div className="card form">
          <p className="muted small">One verse per line, then a dash and the reference:<br /><code>The Lord is my shepherd; I shall not want. — Psalm 23:1</code></p>
          <textarea rows={8} value={bulk} onChange={(e) => setBulk(e.target.value)} />
          <div className="actions"><button className="btn gold" disabled={busy} onClick={importBulk}>Add {parseBulk().filter(Boolean).length} verses</button></div>
        </div>
      )}

      {items === null ? <p className="muted">Loading…</p> : (
        <div className="rows">
          {shown.map((v) => (
            <div key={v.id} className="row static">
              <div className="row-main">
                <div className="row-title verse">“{v.text}”</div>
                <div className="muted small">{v.reference}</div>
              </div>
              <button className={`pill ${v.published ? "live" : ""}`} onClick={() => toggle(v)} title="Turn on/off">{v.published ? "On" : "Off"}</button>
              <button className="icon-btn" onClick={() => del(v)} title="Remove">✕</button>
            </div>
          ))}
          {shown.length === 0 && <div className="card empty">No verses yet.</div>}
        </div>
      )}
      <Toast toast={toast} />
    </section>
  );
}
