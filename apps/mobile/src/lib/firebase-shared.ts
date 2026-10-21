// Pure helpers shared by the .native (RN Firebase) and .web (Firebase JS SDK) lib files.

export function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error(message)), ms)),
  ]);
}

// Firestore Timestamp (either SDK) → epoch ms, or null.
export function toMillis(value: unknown): number | null {
  if (value && typeof value === "object" && "toMillis" in value && typeof value.toMillis === "function") {
    const ms: unknown = value.toMillis();
    return typeof ms === "number" ? ms : null;
  }
  return null;
}

export type DocData = Record<string, unknown>;
