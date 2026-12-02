// Field definitions for the simple content types (port of admin/src/schemas.js).
// Each becomes a list + editor in the dashboard, and the app reads exactly these field names.
import type { ChurchEvent, Sermon, Update } from "@zion/models";
import type { FieldDef } from "@/components/admin-ui";
import type { WithId } from "@/lib/firebase-client";

export type SchemaName = "updates" | "sermons" | "events";

interface SchemaItems {
  updates: Update;
  sermons: Sermon;
  events: ChurchEvent;
}

/** An item as listed/edited: stored fields may be missing on older or new docs. */
export type SchemaItem<K extends SchemaName> = Partial<WithId<SchemaItems[K]>>;

export interface Schema<K extends SchemaName = SchemaName> {
  collection: K;
  title: string;
  singular: string;
  intro: string;
  sortBy: keyof SchemaItems[K] & string;
  fields: readonly FieldDef[];
  listLine: (x: SchemaItem<K>) => string;
}

const updates: Schema<"updates"> = {
  collection: "updates",
  title: "Weekly updates",
  singular: "update",
  intro: "News, gist and stories for the church family. They appear on Home (latest 3) and on the More tab. Future-dated updates stay hidden until their date.",
  sortBy: "date",
  fields: [
    { key: "title", label: "Title", type: "text", required: true, max: 80 },
    { key: "category", label: "Category", type: "select", options: ["News", "Announcement", "Gist", "Story", "Testimony", "Teaching", "Event"], default: "News" },
    { key: "date", label: "Date", type: "date", required: true, help: "Shows on this date. Pick a future date to schedule it." },
    { key: "body", label: "Text", type: "textarea", required: true, rows: 8 },
    { key: "image", label: "Image link (optional)", type: "url", help: "Paste a link to a photo (e.g. from the website or Google Drive public link)." },
  ],
  listLine: (x) => `${x.category || "News"} · ${x.date || "no date"}`,
};

const sermons: Schema<"sermons"> = {
  collection: "sermons",
  title: "Sermons",
  singular: "sermon",
  intro: "Each sermon links to YouTube, Spotify and Apple Podcasts. Newest first in the Sermons tab.",
  sortBy: "date",
  fields: [
    { key: "title", label: "Sermon title", type: "text", required: true, max: 90 },
    { key: "speaker", label: "Preacher", type: "text", default: "Pastor Ayo Shobowale" },
    { key: "series", label: "Series / service", type: "text", default: "Sunday Service" },
    { key: "date", label: "Date preached", type: "date", required: true },
    { key: "youtube", label: "YouTube link", type: "url" },
    { key: "spotify", label: "Spotify link", type: "url" },
    { key: "apple", label: "Apple Podcasts link", type: "url" },
    { key: "thumb", label: "Thumbnail image link (optional)", type: "url" },
  ],
  listLine: (x) => `${x.speaker || ""} · ${x.date || "no date"}`,
};

const events: Schema<"events"> = {
  collection: "events",
  title: "Events",
  singular: "event",
  intro: "Upcoming events show on the More tab until they end. Past events drop off automatically.",
  sortBy: "date",
  fields: [
    { key: "title", label: "Event name", type: "text", required: true, max: 80 },
    { key: "date", label: "Start date", type: "date", required: true },
    { key: "endDate", label: "End date (optional)", type: "date" },
    { key: "time", label: "Time", type: "text", placeholder: "e.g. 9:00 AM" },
    { key: "location", label: "Location", type: "text", default: "Zion HQ, Opebi, Ikeja" },
    { key: "description", label: "Description", type: "textarea", rows: 4 },
    { key: "link", label: "Registration / info link (optional)", type: "url" },
    { key: "linkLabel", label: "Link button text", type: "text", placeholder: "Register" },
    { key: "image", label: "Image link (optional)", type: "url" },
  ],
  listLine: (x) => `${x.date || "no date"}${x.endDate ? " → " + x.endDate : ""}${x.location ? " · " + x.location : ""}`,
};

export const SCHEMAS: { [K in SchemaName]: Schema<K> } = { updates, sermons, events };
