/**
 * Sets or removes the CMS role custom claim for a user, or migrates legacy triviaEditors docs.
 *
 *   npm run set-role --workspace @zion/cms -- <email> <owner|editor|none>
 *   npm run set-role --workspace @zion/cms -- --migrate
 *
 * Uses the FIREBASE_* admin env from apps/cms/.env.local (or the current environment).
 * Refresh tokens are revoked after every change so existing sessions must sign in again.
 */
import { existsSync } from "node:fs";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const ROLES = ["owner", "editor"] as const;
type Role = (typeof ROLES)[number];

const envFile = new URL("../.env.local", import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
if (!projectId || !clientEmail || !privateKey) {
  console.error("Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY (apps/cms/.env.local).");
  process.exit(1);
}
const app = initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
const auth = getAuth(app);

async function applyRole(adminAuth: Auth, uid: string, role: Role | null): Promise<void> {
  const user = await adminAuth.getUser(uid);
  const claims: Record<string, unknown> = { ...(user.customClaims ?? {}) };
  if (role) claims.role = role;
  else delete claims.role;
  await adminAuth.setCustomUserClaims(uid, claims);
  await adminAuth.revokeRefreshTokens(uid);
}

async function migrate(): Promise<void> {
  const snap = await getFirestore(app).collection("triviaEditors").where("enabled", "==", true).get();
  let done = 0;
  for (const doc of snap.docs) {
    try {
      const user = await auth.getUser(doc.id);
      if (user.customClaims?.role === "owner" || user.customClaims?.role === "editor") {
        console.log(`skip  ${doc.id} (${user.email ?? "no email"}) already ${String(user.customClaims.role)}`);
        continue;
      }
      await applyRole(auth, doc.id, "editor");
      console.log(`editor ${doc.id} (${user.email ?? "no email"})`);
      done++;
    } catch (error) {
      console.error(`fail  ${doc.id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  console.log(`Migrated ${done} of ${snap.size} enabled triviaEditors.`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args[0] === "--migrate") return migrate();
  const [email, roleArg] = args;
  if (!email || !roleArg || !(roleArg === "none" || (ROLES as readonly string[]).includes(roleArg))) {
    console.error("Usage: set-role <email> <owner|editor|none>   |   set-role --migrate");
    process.exit(1);
  }
  let user;
  try {
    user = await auth.getUserByEmail(email);
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "auth/user-not-found") {
      console.error(`No Firebase user with email ${email}. Sign in to the CMS with Google once first, then rerun.`);
      process.exit(1);
    }
    throw error;
  }
  const role = roleArg === "none" ? null : (roleArg as Role);
  await applyRole(auth, user.uid, role);
  console.log(`${email} (${user.uid}): role ${role ?? "removed"}; refresh tokens revoked.`);
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
