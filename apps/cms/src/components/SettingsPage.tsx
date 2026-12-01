"use client";
// App-wide links, giving details and notification times (port of admin/src/pages/Settings.jsx).
import { useEffect, useState } from "react";
import type { AppSettings, GivingSettings, NotifySettings } from "@zion/models";
import { getSettings, saveSettings } from "@/lib/firebase-client";
import { Field, Toast, useToast, validate, type FieldDef } from "@/components/admin-ui";

const CHURCH_FIELDS: FieldDef[] = [
  { key: "serviceTime", label: "Service time", type: "text", placeholder: "Sundays · 9:00 AM" },
  { key: "location", label: "Address", type: "text" },
  { key: "email", label: "Contact email", type: "text" },
  { key: "pastor", label: "Pastor's name (devotional byline)", type: "text", placeholder: "Pastor Ayo Shobowale" },
  { key: "prayerMeetLink", label: "Morning prayer link (Google Meet)", type: "url", help: "Used by “Join prayer” and inside prayer alarm notifications." },
  { key: "joinLink", label: "“Find a church home” link", type: "url" },
  { key: "youtube", label: "YouTube channel", type: "url" },
  { key: "spotify", label: "Spotify show", type: "url" },
  { key: "applePodcast", label: "Apple Podcasts", type: "url" },
  { key: "instagram", label: "Instagram", type: "url" },
  { key: "website", label: "Website", type: "url" },
];
const GIVING_FIELDS: FieldDef[] = [
  { key: "bank", label: "Bank", type: "text" },
  { key: "accountName", label: "Account name", type: "text" },
  { key: "accountNumber", label: "Account number", type: "text" },
  { key: "note", label: "Thank-you note", type: "text" },
];
const NOTIFY_FIELDS: FieldDef[] = [
  { key: "devotionalTitle", label: "6 AM notification title", type: "text", placeholder: "Dear Christlike 🌅" },
  { key: "devotionalBody", label: "6 AM text when no devotional is set", type: "text", placeholder: "Start your day with Jesus. Today's devotional is ready for you." },
  { key: "verseTitle", label: "Scripture pop-up title", type: "text", placeholder: "A word for you ✦" },
];

/** Form state: values keyed by field name; selects hand back strings until save converts them. */
type Bag = Record<string, string | number | undefined>;
type SettingsForm = Omit<AppSettings, "giving" | "notify"> & { giving: Bag & GivingSettings; notify: Bag & Omit<NotifySettings, never> } & Record<string, unknown>;
type Group = "giving" | "notify";

export function SettingsPage() {
  const [s, setS] = useState<SettingsForm | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, show] = useToast();

  useEffect(() => {
    getSettings()
      .then((x) => setS({ ...x, giving: { ...(x.giving ?? {}) }, notify: { ...(x.notify ?? {}) } }))
      .catch(() => { setS({ giving: {}, notify: {} }); show("Couldn't load settings.", "error"); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!s) return <p className="muted">Loading…</p>;
  const set = (k: string, v: string) => setS((x) => (x ? { ...x, [k]: v } : x));
  const setIn = (grp: Group, k: string, v: string) => setS((x) => (x ? { ...x, [grp]: { ...(x[grp] || {}), [k]: v } } : x));
  const errors = { ...validate(CHURCH_FIELDS, s) };
  const n: Bag = s.notify || {};

  const submit = async () => {
    if (Object.keys(errors).length) return show("Fix the highlighted links first.", "error");
    const h = Number(n.devotionalHour ?? 6), vc = Number(n.dailyVerseCount ?? 3), a = Number(n.verseWindowStart ?? 9), b = Number(n.verseWindowEnd ?? 21);
    if (!(h >= 0 && h <= 23) || !(vc >= 0 && vc <= 8) || !(a >= 0 && a < b && b <= 23)) return show("Check the notification times.", "error");
    setBusy(true);
    try {
      await saveSettings({
        ...(s as AppSettings),
        notify: { ...(n as NotifySettings), devotionalHour: h, devotionalMinute: Number(n.devotionalMinute ?? 0), dailyVerseCount: vc, verseWindowStart: a, verseWindowEnd: b },
      });
      show("Saved. Phones pick this up the next time the app opens.");
    } catch {
      show("Couldn't save.", "error");
    }
    setBusy(false);
  };

  const hours = Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>);

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>App settings</h1>
          <p className="muted">Links, giving details and notification times used across the app. Leave a box empty to keep the app's built-in value.</p>
        </div>
        <button className="btn gold" disabled={busy} onClick={submit}>Save settings</button>
      </header>

      <h2>Church & links</h2>
      <div className="card form grid2">
        {CHURCH_FIELDS.map((f) => <Field key={f.key} field={f} value={s[f.key]} onChange={(v) => set(f.key, v)} error={errors[f.key]} />)}
      </div>

      <h2>Giving</h2>
      <div className="card form grid2">
        {GIVING_FIELDS.map((f) => <Field key={f.key} field={f} value={s.giving?.[f.key]} onChange={(v) => setIn("giving", f.key, v)} />)}
      </div>

      <h2>Notifications</h2>
      <div className="card form grid2">
        <label className="field"><span className="field-label">6 AM devotional — time</span>
          <div className="inline">
            <select value={n.devotionalHour ?? 6} onChange={(e) => setIn("notify", "devotionalHour", e.target.value)}>
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, "0")}</option>)}
            </select>:
            <select value={n.devotionalMinute ?? 0} onChange={(e) => setIn("notify", "devotionalMinute", e.target.value)}>
              {[0, 15, 30, 45].map((m) => <option key={m} value={m}>{String(m).padStart(2, "0")}</option>)}
            </select>
          </div>
        </label>
        <label className="field"><span className="field-label">Scripture pop-ups per day</span>
          <select value={n.dailyVerseCount ?? 3} onChange={(e) => setIn("notify", "dailyVerseCount", e.target.value)}>
            {Array.from({ length: 9 }, (_, i) => <option key={i} value={i}>{i === 0 ? "Off" : i}</option>)}
          </select>
        </label>
        <label className="field"><span className="field-label">Pop-ups between</span>
          <div className="inline">
            <select value={n.verseWindowStart ?? 9} onChange={(e) => setIn("notify", "verseWindowStart", e.target.value)}>{hours}</select>
            and
            <select value={n.verseWindowEnd ?? 21} onChange={(e) => setIn("notify", "verseWindowEnd", e.target.value)}>{hours}</select>
          </div>
        </label>
        {NOTIFY_FIELDS.map((f) => <Field key={f.key} field={f} value={n[f.key]} onChange={(v) => setIn("notify", f.key, v)} />)}
      </div>
      <p className="muted small">Each member can still turn the 6 AM prompt and pop-ups off for themselves in the app's Reminders screen.</p>
      <Toast toast={toast} />
    </section>
  );
}
