// Shared (client + server) content-type definitions and validation.
// Field names mirror apps/mobile/src/types.ts so the app can read these collections later.
import { z } from "zod";

export type FieldKind = "text" | "textarea" | "options" | "answer" | "difficulty" | "number" | "set" | "checkbox";

export interface FieldDef {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  hint?: string;
}

export const TYPE_KEYS = ["trivia", "trivia-sets"] as const;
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

const req = (max: number, msg: string) => z.string().trim().min(1, msg).max(max);

export const schemas = {
  trivia: z
    .object({
      q: req(500, "Enter a question."),
      options: z.array(req(200, "Fill in all four answers.")).length(4, "Fill in all four answers."),
      answer: z.number().int().min(0, "Choose the correct answer.").max(3, "Choose the correct answer."),
      ref: req(100, "Add a scripture reference."),
      difficulty: z.enum(["easy", "medium", "hard"]),
      setId: z.string().trim().regex(/^[A-Za-z0-9_-]{1,128}$/, "Choose a set."),
      published: z.boolean(),
    })
    .refine((v) => new Set(v.options.map((o) => o.toLowerCase())).size === 4, {
      message: "Answer choices must be different.",
      path: ["options"],
    }),
  "trivia-sets": z.object({
    title: req(200, "Enter a title."),
    order: z.number({ message: "Enter an order number." }).int("Order must be a whole number.").min(0).max(100000),
    retryable: z.boolean(),
    published: z.boolean(),
  }),
} satisfies Record<TypeKey, z.ZodType>;

export type ContentInput<K extends TypeKey> = z.infer<(typeof schemas)[K]>;

export const contentTypes: Record<TypeKey, ContentTypeDef> = {
  trivia: {
    key: "trivia",
    collection: "triviaQuestions",
    label: "Trivia questions",
    singular: "question",
    titleField: "q",
    subtitleField: "ref",
    fields: [
      { name: "setId", label: "Set", kind: "set", required: true },
      { name: "q", label: "Question", kind: "textarea", required: true },
      { name: "options", label: "Answers", kind: "options", required: true },
      { name: "answer", label: "Correct answer", kind: "answer", required: true },
      { name: "difficulty", label: "Difficulty", kind: "difficulty", required: true },
      { name: "ref", label: "Scripture reference", kind: "text", required: true, hint: "e.g. Genesis 6:14" },
    ],
  },
  "trivia-sets": {
    key: "trivia-sets",
    collection: "triviaSets",
    label: "Trivia",
    singular: "set",
    titleField: "title",
    subtitleField: "order",
    fields: [
      { name: "title", label: "Title", kind: "text", required: true, hint: "e.g. Trivia1" },
      { name: "order", label: "Order", kind: "number", required: true, hint: "Lower numbers show first in the app." },
      { name: "retryable", label: "Retryable", kind: "checkbox", hint: "Off = one try per member. Leaderboard points only ever count a member's best score per set, so retries can't farm points." },
    ],
  },
};

export function isTypeKey(value: string): value is TypeKey {
  return (TYPE_KEYS as readonly string[]).includes(value);
}

export const ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

/** Plain JSON-safe values for the editor form. */
export type FormValues = Record<string, string | number | boolean | string[]>;

export function emptyValues(type: TypeKey): FormValues {
  const values: FormValues = { published: false };
  for (const f of contentTypes[type].fields) {
    if (f.kind === "options") values[f.name] = ["", "", "", ""];
    else if (f.kind === "answer") values[f.name] = 0;
    else if (f.kind === "difficulty") values[f.name] = "easy";
    else if (f.kind === "number") values[f.name] = 0;
    else if (f.kind === "checkbox") values[f.name] = true;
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

/** Starter trivia sets and which starter-NNN questions belong to each. */
export const STARTER_SETS = [1, 2, 3, 4].map((n) => ({ id: `trivia-${n}`, title: `Trivia${n}`, order: n }));
export function starterSetId(questionId: string): string | null {
  const m = /^starter-(\d{3})$/.exec(questionId);
  if (!m) return null;
  const n = Number(m[1]);
  if (n < 1 || n > 39) return null;
  return `trivia-${Math.min(4, Math.ceil(n / 10))}`;
}
