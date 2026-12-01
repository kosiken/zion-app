import { niceDate } from "@/lib/dates";

interface PreviewData {
  date: string;
  title: string;
  verse: string;
  reference: string;
  body: string;
  confession: string;
  prayer: string;
}

// A close copy of the app's Home card + devotional reader, so the writer sees
// exactly how the text will sit on a phone (including clipping on Home).
export default function DevotionalPreview({ d, mins }: { d: PreviewData; mins: number }) {
  return (
    <div className="preview-col">
      <div className="muted small center">How it looks in the app</div>
      <div className="phone">
        <div className="phone-screen">
          <div className="p-eyebrow">Dear Christlike · {d.date ? niceDate(d.date, { weekday: "long", day: "numeric", month: "long" }) : "Evergreen"}</div>
          <div className="p-card">
            <div className="p-row"><span className="p-pill">Today&apos;s Devotional</span><span className="p-meta">{mins} min read</span></div>
            <div className="p-h2 clamp-2">{d.title || "Title"}</div>
            <div className="p-verse clamp-3">“{d.verse || "Anchor verse"}”</div>
            <div className="p-ref">{d.reference || "Reference"}</div>
            <div className="p-link">Read &amp; be blessed →</div>
          </div>
          <div className="p-divider">Reader</div>
          <div className="p-title">{d.title || "Title"}</div>
          <div className="p-meta">{mins} min read</div>
          <div className="p-versebox">
            <div className="p-verse">{d.verse || "Anchor verse"}</div>
            <div className="p-ref">— {d.reference || "Reference"}</div>
          </div>
          {String(d.body || "Your devotional text…").split("\n").filter((p) => p.trim()).map((p, i) => <p key={i} className="p-para">{p}</p>)}
          {d.confession && <div className="p-confession"><div className="p-label">Confession</div><div className="p-italic">{d.confession}</div></div>}
          {d.prayer && <div className="p-prayer"><div className="p-label">Prayer</div><div className="p-italic">{d.prayer}</div></div>}
        </div>
      </div>
    </div>
  );
}
