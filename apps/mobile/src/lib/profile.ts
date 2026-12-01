// Cloud profile: users/{uid} in Firestore, mirrored to the local AsyncStorage
// cache so the app works offline and the rest of the code keeps reading
// KEYS.profile exactly as before.
//
// Rules this honors (from the Firebase brief):
//  - Identity is the Firebase Auth UID, not the old local "u-*" id.
//  - A returning account's cloud data is NEVER silently overwritten by an old
//    phone's local data. Migration only fills a brand-new cloud profile.
//  - Photos stay LOCAL (file:// URIs don't resolve on other devices), so we do
//    not write the photo to Firestore.
//  - Passwords are never stored anywhere.
import {
  getFirestoreModule,
  firestoreInstance,
  isFirebaseConfigured,
} from "./firebase";
import { getJSON, setJSON, KEYS } from "./storage";
import type { Firestore, FirestoreModule, FirebaseUser } from "./firebase";
import type { User } from "@zion/models";

/** The local profile cache at KEYS.profile (shared across the app). */
export interface LocalProfile {
  /** Firebase Auth UID once signed in. */
  id?: string;
  name?: string;
  email?: string | null;
  /** Local file:// URI; never synced. */
  photo?: string | null;
}
export interface ProfileSyncResult {
  onboarded: boolean;
}
export interface CompleteOnboardingInput {
  name?: string | null;
  photo?: string | null;
}
interface FsCtx {
  mod: FirestoreModule;
  db: Firestore;
}

const USERS = "users";

function fs(): FsCtx | null {
  const mod = getFirestoreModule();
  const db = firestoreInstance();
  if (!mod || !db) return null;
  return { mod, db };
}

function userRef(ctx: FsCtx, uid: string) {
  return ctx.mod.doc(ctx.db, USERS, uid);
}

// Read local cache (the legacy shape used across the app).
async function localProfile(): Promise<LocalProfile> {
  return (await getJSON<LocalProfile>(KEYS.profile)) || {};
}

// Called right after sign-in / sign-up from the app root.
// Returns { onboarded } so routing knows whether to show onboarding.
export async function syncProfileOnAuth(user: FirebaseUser | null | undefined): Promise<ProfileSyncResult> {
  if (!user) return { onboarded: false };
  const uid = user.uid;
  const ctx = fs();

  const local = await localProfile();

  // No Firestore available (web / unconfigured): keep working locally, but
  // pin identity to the UID so the leaderboard row is stable.
  if (!ctx || !isFirebaseConfigured()) {
    const merged = {
      ...local,
      id: uid,
      name: local.name || user.displayName || "Friend",
      email: user.email || local.email || null,
    };
    await setJSON(KEYS.profile, merged);
    const onboarded = !!(await getJSON<boolean>(KEYS.onboarded, false)) && !!merged.name;
    return { onboarded };
  }

  const ref = userRef(ctx, uid);
  let snap;
  try {
    snap = await ctx.mod.getDoc(ref);
  } catch (e) {
    // Permission/offline: trust local flag, don't block the user.
    const onboarded = !!(await getJSON<boolean>(KEYS.onboarded, false));
    return { onboarded };
  }

  if (snap.exists()) {
    // Returning account — cloud is the source of truth. Do NOT overwrite it
    // with old local data. Pull cloud name down into the local cache.
    const data = (snap.data() || {}) as Partial<User>;
    const merged = {
      ...local,
      id: uid,
      name: data.name || user.displayName || local.name || "Friend",
      email: user.email || data.email || null,
      // photo stays whatever is local; never sourced from cloud.
    };
    await setJSON(KEYS.profile, merged);
    // Onboarding is done once `onboardedAt` is set. `null` means the account was
    // created but onboarding wasn't finished. A missing field is an account from
    // before this rule: treat it as onboarded and record the timestamp.
    const onboarded = data.onboardedAt !== null;
    if (onboarded && data.onboardedAt === undefined) {
      ctx.mod
        .setDoc(ref, { onboardedAt: ctx.mod.serverTimestamp() }, { merge: true })
        .catch(() => {});
    }
    await setJSON(KEYS.onboarded, onboarded);
    return { onboarded };
  }

  // Brand-new cloud profile. Safe to seed from the account + any local name.
  const name = user.displayName || local.name || "Friend";
  try {
    await ctx.mod.setDoc(ref, {
      uid,
      name,
      email: user.email || null,
      // Set by completeOnboarding(); null until then.
      onboardedAt: null,
      createdAt: ctx.mod.serverTimestamp(),
      updatedAt: ctx.mod.serverTimestamp(),
    });
  } catch {
    /* if the write fails we still let them in; onboarding can retry */
  }

  const merged = { ...local, id: uid, name, email: user.email || null };
  await setJSON(KEYS.profile, merged);

  // A fresh cloud profile means they haven't onboarded on this account yet,
  // UNLESS sign-up already supplied a name (then onboarding is just the photo).
  const onboarded = false;
  return { onboarded };
}

// Persist a display-name change to both Firestore and the local cache.
export async function updateDisplayName(name: string | null | undefined): Promise<void> {
  const clean = (name || "").trim();
  if (!clean) return;
  const local = await localProfile();
  const uid = local.id;
  const merged = { ...local, name: clean };
  await setJSON(KEYS.profile, merged);

  const ctx = fs();
  if (!ctx || !uid) return;
  try {
    await ctx.mod.setDoc(
      userRef(ctx, uid),
      { name: clean, updatedAt: ctx.mod.serverTimestamp() },
      { merge: true }
    );
  } catch {
    /* local cache already updated; cloud will catch up on next write */
  }
}

// Mark onboarding complete for this account (name confirmed, photo optional).
export async function completeOnboarding({ name, photo }: CompleteOnboardingInput): Promise<void> {
  const local = await localProfile();
  const uid = local.id;
  const clean = (name || local.name || "Friend").trim();
  const merged = { ...local, name: clean, photo: photo || local.photo || null };
  await setJSON(KEYS.profile, merged);
  await setJSON(KEYS.onboarded, true);

  const ctx = fs();
  if (ctx && uid) {
    try {
      await ctx.mod.setDoc(
        userRef(ctx, uid),
        {
          name: clean,
          onboardedAt: ctx.mod.serverTimestamp(),
          updatedAt: ctx.mod.serverTimestamp(),
        },
        { merge: true }
      );
    } catch {
      /* non-fatal */
    }
  }
}
