// Shared (client + server) content-type definitions and validation.
// Field names mirror apps/mobile/src/types.ts so the app can read these collections later.
import { z } from "zod";

export type FieldKind = "text" | "textarea" | "url" | "date" | "optionalDate" | "options" | "answer" | "difficulty";

export interface FieldDef {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  hint?: string;
}

export const TYPE_KEYS = ["trivia", "updates", "devotionals", "sermons", "verses"] as const;
export type TypeKey = (typeof TYPE_KEYS)[number];

export interface ContentTypeDef {
  key: TypeKey;
  collection: string;
  label: string;
  singular: string;
  titleField: string;
  subtitleField: string;
  fields: FieldDef[];
}

const str = (max: number) => z.string().trim().max(max);
const req = (max: number, msg: string) => z.string().trim().min(1, msg).max(max);
const isoDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date.");
const url = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Use a full http(s) URL or leave blank.");

export const schemas = {
  trivia: z
    .object({
      q: req(500, "Enter a question."),
      options: z.array(req(200, "Fill in all four answers.")).length(4, "Fill in all four answers."),
      answer: z.number().int().min(0, "Choose the correct answer.").max(3, "Choose the correct answer."),
      ref: req(100, "Add a scripture reference."),
      difficulty: z.enum(["easy", "medium", "hard"]),
      published: z.boolean(),
    })
    .refine((v) => new Set(v.options.map((o) => o.toLowerCase())).size === 4, {
      message: "Answer choices must be different.",
      path: ["options"],
    }),
  updates: z.object({
    date: isoDate,
    title: req(200, "Enter a title."),
    category: str(60),
    body: req(10000, "Enter the post body."),
    image: url,
    published: z.boolean(),
  }),
  devotionals: z.object({
    date: z.union([z.literal(""), isoDate]),
    title: req(200, "Enter a title."),
    verse: req(1000, "Enter the verse text."),
    reference: req(100, "Enter the verse reference."),
    body: req(20000, "Enter the devotional body."),
    prayer: str(5000),
    confession: str(5000),
    published: z.boolean(),
  }),
  sermons: z.object({
    title: req(200, "Enter a title."),
    series: str(200),
    speaker: str(200),
    date: isoDate,
    youtube: url,
    spotify: url,
    apple: url,
    thumb: url,
    published: z.boolean(),
  }),
  verses: z.object({
    text: req(1000, "Enter the verse text."),
    reference: req(100, "Enter the reference."),
    published: z.boolean(),
  }),
} satisfies Record<TypeKey, z.ZodType>;

export type ContentInput<K extends TypeKey> = z.infer<(typeof schemas)[K]>;

export const contentTypes: Record<TypeKey, ContentTypeDef> = {
  trivia: {
    key: "trivia",
    collection: "triviaQuestions",
    label: "Trivia",
    singular: "question",
    titleField: "q",
    subtitleField: "ref",
    fields: [
      { name: "q", label: "Question", kind: "textarea", required: true },
      { name: "options", label: "Answers", kind: "options", required: true },
      { name: "answer", label: "Correct answer", kind: "answer", required: true },
      { name: "difficulty", label: "Difficulty", kind: "difficulty", required: true },
      { name: "ref", label: "Scripture reference", kind: "text", required: true, hint: "e.g. Genesis 6:14" },
    ],
  },
  updates: {
    key: "updates",
    collection: "updates",
    label: "Updates",
    singular: "post",
    titleField: "title",
    subtitleField: "date",
    fields: [
      { name: "title", label: "Title", kind: "text", required: true },
      { name: "date", label: "Date", kind: "date", required: true },
      { name: "category", label: "Category", kind: "text", hint: "e.g. Announcement" },
      { name: "body", label: "Body", kind: "textarea", required: true },
      { name: "image", label: "Image URL", kind: "url" },
    ],
  },
  devotionals: {
    key: "devotionals",
    collection: "devotionals",
    label: "Devotionals",
    singular: "devotional",
    titleField: "title",
    subtitleField: "date",
    fields: [
      { name: "title", label: "Title", kind: "text", required: true },
      { name: "date", label: "Date", kind: "optionalDate", hint: "Leave blank for an evergreen devotional." },
      { name: "verse", label: "Verse", kind: "textarea", required: true },
      { name: "reference", label: "Reference", kind: "text", required: true },
      { name: "body", label: "Body", kind: "textarea", required: true },
      { name: "prayer", label: "Prayer", kind: "textarea" },
      { name: "confession", label: "Confession", kind: "textarea" },
    ],
  },
  sermons: {
    key: "sermons",
    collection: "sermons",
    label: "Sermons",
    singular: "sermon",
    titleField: "title",
    subtitleField: "date",
    fields: [
      { name: "title", label: "Title", kind: "text", required: true },
      { name: "series", label: "Series", kind: "text" },
      { name: "speaker", label: "Speaker", kind: "text" },
      { name: "date", label: "Date", kind: "date", required: true },
      { name: "youtube", label: "YouTube URL", kind: "url" },
      { name: "spotify", label: "Spotify URL", kind: "url" },
      { name: "apple", label: "Apple Podcasts URL", kind: "url" },
      { name: "thumb", label: "Thumbnail URL", kind: "url" },
    ],
  },
  verses: {
    key: "verses",
    collection: "verses",
    label: "Verses",
    singular: "verse",
    titleField: "text",
    subtitleField: "reference",
    fields: [
      { name: "text", label: "Text", kind: "textarea", required: true },
      { name: "reference", label: "Reference", kind: "text", required: true },
    ],
  },
};

export function isTypeKey(value: string): value is TypeKey {
  return (TYPE_KEYS as readonly string[]).includes(value);
}

/** Plain JSON-safe values for the editor form. */
export type FormValues = Record<string, string | number | boolean | string[]>;

export function emptyValues(type: TypeKey): FormValues {
  const values: FormValues = { published: false };
  for (const f of contentTypes[type].fields) {
    if (f.kind === "options") values[f.name] = ["", "", "", ""];
    else if (f.kind === "answer") values[f.name] = 0;
    else if (f.kind === "difficulty") values[f.name] = "easy";
    else values[f.name] = "";
  }
  return values;
}

export function validate(type: TypeKey, input: unknown):
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; error: string } {
  const result = schemas[type].safeParse(input);
  if (result.success) return { ok: true, data: result.data as Record<string, unknown> };
  return { ok: false, error: result.error.issues[0]?.message ?? "Invalid input." };
}
