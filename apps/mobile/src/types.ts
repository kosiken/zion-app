// App-side view types derived from the canonical Firestore models (@zion/models).
//
// Content is read through Firestore's REST API (src/lib/content.ts), which
// returns Timestamps as ISO strings and adds the doc `id`. Bundled starter
// content (src/data/seed.ts) has no admin stamp or `published` flag. These
// types cover all three sources.
import type {
  AdminStamp,
  AppSettings,
  ChurchEvent,
  Devotional,
  Publishable,
  Sermon,
  TriviaQuestion,
  Update,
  Verse,
} from "@zion/models";

/** Fields every content item may carry beyond the model's core fields. */
interface ContentMeta {
  /** Firestore doc id (absent on bundled starter items). */
  id?: string;
  published?: boolean;
  /** ISO timestamp string from the REST API. */
  updatedAt?: string;
  updatedBy?: string;
}

/** A content doc as the app holds it: core fields required, admin/meta fields optional. */
export type ContentItem<T extends Publishable & AdminStamp> = Omit<T, keyof AdminStamp | keyof Publishable> & ContentMeta;

export type DevotionalItem = ContentItem<Devotional>;
export type UpdateItem = ContentItem<Update>;
export type SermonItem = ContentItem<Sermon>;
export type EventItem = ContentItem<ChurchEvent>;
export type VerseItem = Omit<ContentItem<Verse>, "createdAt"> & { createdAt?: string };

/** settings/app as returned by the REST API (timestamps as strings, plus `id`). */
export type AppSettingsDoc = Omit<AppSettings, keyof AdminStamp> & ContentMeta;

/** A bundled trivia question (src/data/trivia.ts): the CMS shape minus set/publish metadata. */
export type TriviaItem = Pick<TriviaQuestion, "q" | "options" | "answer" | "ref">;
