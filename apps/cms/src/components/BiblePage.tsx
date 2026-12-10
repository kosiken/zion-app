"use client";
// Licence keys for publisher-owned Bible translations (port of admin/src/pages/Bible.jsx). Saved in
// settings/app (bible), which every phone reads, so a key works without a new app build.
import { useEffect, useState } from "react";
import type { BibleSettings } from "@zion/models";
import { getSettings, saveSettings } from "@/lib/firebase-client";
import { Toast, useToast } from "@/components/admin-ui";

const WANTED: [string, string, string][] = [
  ["NKJV", "New King James Version", "Thomas Nelson"],
  ["AMPC", "Amplified Bible, Classic Edition", "The Lockman Foundation"],
  ["TPT", "The Passion Translation", "Passion & Fire Ministries"],
  ["NLT", "New Living Translation", "Tyndale House"],
  ["MSG", "The Message", "NavPress"],
  ["ESV", "English Standard Version", "Crossway"],
  ["NIV", "New International Version", "Biblica"],
  ["NASB", "New American Standard Bible", "The Lockman Foundation"],
];
const YV = "https://api.youversion.com/v1";

type Form = Omit<BibleSettings, "youversionIds"> & { apiBibleIds: Record<string, string>; youversionIds: Record<string, string | number> };
type Grp = "apiBibleIds" | "youversionIds";
interface YvBible { id?: string | number; abbreviation?: string; title?: string }
interface CheckRow { ab: string; name: string; id: string; status: "ready" | "accept" | "missing"; title: string }
type Check = { loading: true } | { error: string } | { rows: CheckRow[] } | null;

export function BiblePage() {
  const [s, setS] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [check, setCheck] = useState<Check>(null);
  const [toast, show] = useToast();

  useEffect(() => {
    getSettings()
      .then((x) => setS({ apiBibleIds: {}, youversionIds: {}, ...(x.bible || {}) } as Form))
      .catch(() => { setS({ apiBibleIds: {}, youversionIds: {} }); show("Couldn't load settings.", "error"); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!s) return <p className="muted">Loading…</p>;
  const set = (k: keyof BibleSettings, v: string) => setS((x) => (x ? { ...x, [k]: v } : x));
  const setIn = (grp: Grp, k: string, v: string) => setS((x) => (x ? { ...x, [grp]: { ...(x[grp] || {}), [k]: v } } : x));

  const save = async () => {
    setBusy(true);
    try {
      // settings/app is saved with merge, which merges nested maps too: write cleared ids as "" so they actually clear.
      const clean = (o: Record<string, string | number> | undefined) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, String(v ?? "").trim()]));
      await saveSettings({ bible: {
        youversionKey: (s.youversionKey || "").trim(), esvKey: (s.esvKey || "").trim(), nltKey: (s.nltKey || "").trim(),
        apiBibleKey: (s.apiBibleKey || "").trim(), apiBibleIds: clean(s.apiBibleIds), youversionIds: clean(s.youversionIds),
        ...(s.apiBibleBase ? { apiBibleBase: s.apiBibleBase.trim() } : {}),
      } });
      show("Saved. Members see the new translations the next time the app opens.");
    } catch { show("Couldn't save.", "error"); }
    setBusy(false);
  };

  // Ask YouVersion which of our translations this App Key can read.
  const testYouVersion = async () => {
    if (!s.youversionKey) return show("Paste the YouVersion App Key first.", "error");
    setCheck({ loading: true });
    try {
      const H = { headers: { "X-YVP-App-Key": s.youversionKey.trim() } };
      const fetchAll = async (extra: string) => {
        const out: YvBible[] = [];
        let token = "";
        for (let i = 0; i < 6; i++) {
          const r = await fetch(`${YV}/bibles?language_ranges[]=en&page_size=99${extra}${token ? `&page_token=${encodeURIComponent(token)}` : ""}`, H);
          if (r.status === 401) throw new Error("That App Key wasn't accepted (401).");
          if (!r.ok) throw new Error(`YouVersion answered ${r.status}.`);
          const j = (await r.json()) as { data?: YvBible[]; next_page_token?: string };
          out.push(...(j.data || []));
          token = j.next_page_token || "";
          if (!token) break;
        }
        return out;
      };
      const mine = await fetchAll("");
      let all: YvBible[] = [];
      try { all = await fetchAll("&all_available=true"); } catch { /* optional */ }
      const norm = (b: YvBible) => String(b.abbreviation || "").toUpperCase().replace(/[^A-Z]/g, "");
      const rows: CheckRow[] = WANTED.map(([ab, name]) => {
        const ok = mine.find((b) => norm(b) === ab);
        const exists = all.find((b) => norm(b) === ab);
        return { ab, name, id: ok?.id ? String(ok.id) : "", status: ok ? "ready" : exists ? "accept" : "missing", title: (ok || exists)?.title || "" };
      });
      setCheck({ rows });
      setS((x) => (x ? { ...x, youversionIds: { ...(x.youversionIds || {}), ...Object.fromEntries(rows.filter((r) => r.id).map((r) => [r.ab, r.id])) } } : x));
    } catch (e) {
      setCheck({ error: e instanceof Error ? e.message : "Couldn't reach YouVersion." });
    }
  };

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>Bible translations</h1>
          <p className="muted">KJV, BSB, NHEB and ASV are free and already in the app. The translations below belong to their publishers: paste a licence key here and they read inside the app, with the publisher&apos;s copyright line under each chapter. No new app build is needed.</p>
        </div>
        <button className="btn gold" disabled={busy} onClick={save}>Save keys</button>
      </header>

      <h2>Option 1 · YouVersion Platform (recommended: one key, many versions, free)</h2>
      <div className="card form">
        <ol className="muted small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
          <li>Go to <a href="https://platform.youversion.com" target="_blank" rel="noreferrer">platform.youversion.com</a> and sign in with the church&apos;s YouVersion account.</li>
          <li>Create an app called “Zion TCOG” (describe it as a free, non-profit church app with no ads).</li>
          <li>Open <b>Bible licences</b> and accept the licence for each version you want (NKJV, AMPC, TPT, NLT, MSG, ESV…). Some publishers approve within a few days.</li>
          <li>Copy the <b>App Key</b>, paste it below, press <b>Check which versions work</b>, then <b>Save keys</b>.</li>
        </ol>
        <label className="field"><span className="field-label">YouVersion App Key</span>
          <input value={s.youversionKey || ""} onChange={(e) => set("youversionKey", e.target.value)} placeholder="Paste the App Key" autoComplete="off" /></label>
        <div className="actions"><button className="btn" onClick={testYouVersion}>Check which versions work</button></div>
        {check && "loading" in check && <p className="muted">Checking…</p>}
        {check && "error" in check && <p className="notice">{check.error}</p>}
        {check && "rows" in check && (
          <div className="rows">
            {check.rows.map((r) => (
              <div key={r.ab} className="row">
                <div className="row-main"><div className="row-title">{r.ab} · {r.name}</div><div className="muted small">{r.title}{r.id ? ` · id ${r.id}` : ""}</div></div>
                {r.status === "ready" ? <span className="pill live">Ready</span> : r.status === "accept" ? <span className="pill sched">Accept its licence in the portal</span> : <span className="pill">Not offered on YouVersion</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      <h2>Option 2 · Publishers&apos; own keys (used first when set)</h2>
      <div className="card form grid2">
        <label className="field"><span className="field-label">ESV · Crossway API key</span>
          <input value={s.esvKey || ""} onChange={(e) => set("esvKey", e.target.value)} autoComplete="off" />
          <span className="help">Free for non-commercial apps: <a href="https://api.esv.org" target="_blank" rel="noreferrer">api.esv.org</a> → create an application.</span></label>
        <label className="field"><span className="field-label">NLT · Tyndale API key</span>
          <input value={s.nltKey || ""} onChange={(e) => set("nltKey", e.target.value)} autoComplete="off" />
          <span className="help">Free key: <a href="https://api.nlt.to" target="_blank" rel="noreferrer">api.nlt.to</a>.</span></label>
        <label className="field"><span className="field-label">API.Bible key (American Bible Society)</span>
          <input value={s.apiBibleKey || ""} onChange={(e) => set("apiBibleKey", e.target.value)} autoComplete="off" />
          <span className="help">Free Starter plan: 3 copyrighted versions, non-commercial. <a href="https://api.bible" target="_blank" rel="noreferrer">api.bible</a></span></label>
        <div />
        {WANTED.filter(([ab]) => !["ESV", "NLT"].includes(ab)).map(([ab, name]) => (
          <label key={ab} className="field"><span className="field-label">API.Bible ID for {ab}</span>
            <input value={s.apiBibleIds?.[ab] || ""} onChange={(e) => setIn("apiBibleIds", ab, e.target.value)} placeholder={`Bible ID for ${name}`} /></label>
        ))}
      </div>
      <p className="muted small">
        Keys saved here are sent to every phone running the app (like any key built into a mobile app), so only paste keys issued for the Zion app.
        Chapters from these services are kept only in memory, not stored on the phone, to stay within the publishers&apos; terms.
      </p>
      <Toast toast={toast} />
    </section>
  );
}
