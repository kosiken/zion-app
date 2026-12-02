// End-to-end test of the Zion family feature against the LOCAL emulators
// (project demo-zion). Never touches the live project.
// Run: npm run emulators   (in another terminal)   then   node scripts/test-community.mjs
const PID = "demo-zion";
const AUTH = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const FS = `http://127.0.0.1:8080/v1/projects/${PID}/databases/(default)/documents`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (ok, label) => { ok ? pass++ : fail++; console.log(`${ok ? "✔" : "✘"} ${label}`); };

const enc = (v) =>
  typeof v === "string" ? { stringValue: v } : typeof v === "number" ? { integerValue: String(v) } :
  typeof v === "boolean" ? { booleanValue: v } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));

async function ownerSet(path, data) {
  const r = await fetch(`${FS}/${path}`, { method: "PATCH", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: fields(data) }) });
  if (!r.ok) throw new Error(await r.text());
}
async function ownerList(col) {
  const r = await fetch(`${FS}/${col}?pageSize=300`, { headers: { Authorization: "Bearer owner" } });
  return ((await r.json()).documents || []).map((d) => ({ id: d.name.split("/").pop(), ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, Object.values(v)[0]])) }));
}
async function ownerGet(path) {
  const r = await fetch(`${FS}/${path}`, { headers: { Authorization: "Bearer owner" } });
  if (!r.ok) return null;
  const d = await r.json();
  return Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, Object.values(v)[0]]));
}
// Write as a signed-in member (security rules apply), with createdAt = server time.
async function userCreate(token, path, data) {
  const r = await fetch(`${FS.replace(/\/documents$/, "/documents:commit")}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ writes: [{ update: { name: `projects/${PID}/databases/(default)/documents/${path}`, fields: fields(data) }, currentDocument: { exists: false }, updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }] }] }),
  });
  return r.ok;
}
async function signUp(email) {
  const r = await fetch(`${AUTH}/accounts:signUp?key=fake`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "test-pass-1234", returnSecureToken: true }) });
  const j = await r.json();
  return { uid: j.localId, token: j.idToken };
}
async function outbox() { return ownerList("pushOutbox"); }

const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
const stamp = Date.now();

// Clean slate for the collections this test inspects.
await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PID}/databases/(default)/documents`, { method: "DELETE" });
await ownerSet("settings/app", { community: { enabled: true, maxPerDay: 3, quietStart: "03:00", quietEnd: "03:01", nudges: true, amenMaxPerDay: 5 } });

const names = { A: "Tolu", B: "Femi", C: "Grace", D: "Seun" };
const U = {};
for (const k of Object.keys(names)) {
  U[k] = await signUp(`${k.toLowerCase()}${stamp}@zion.test`);
  await ownerSet(`users/${U[k].uid}`, { name: names[k], communityPush: true, pushToken: `ExponentPushToken[test-${k}]` });
}
await ownerSet(`users/${U.D.uid}`, { name: "Seun", communityPush: false, pushToken: "ExponentPushToken[test-D]" }); // opted out
const act = (u, type, detail = "") => ({ uid: u.uid, name: names[Object.keys(U).find((k) => U[k] === u)], type, detail, day, hidden: false, amens: 0 });

console.log("\n— Security rules —");
check(!(await userCreate(U.A.token, `activity/x1`, { ...act(U.A, "devotional"), uid: U.B.uid })), "can't post as someone else");
check(!(await userCreate(U.A.token, `activity/x2`, act(U.A, "spam"))), "unknown activity type is refused");
check(!(await userCreate(U.A.token, `activity/x3`, { ...act(U.A, "devotional"), amens: 99 })), "can't fake an Amen count");
check(await userCreate(U.A.token, `activity/dev-A`, act(U.A, "devotional")), "member can post their own devotional");
await sleep(2500);
check((await outbox()).length === 0, "an everyday devotional is NOT broadcast");

console.log("\n— Big moments broadcast —");
check(await userCreate(U.A.token, `activity/all-A`, act(U.A, "all_three")), "post: all three done");
await sleep(3000);
let ob = await outbox();
const toAll = ob.filter((m) => m.body.includes("completed all three"));
check(toAll.length === 2, `sent to the 2 opted-in others (got ${toAll.length})`);
check(!toAll.some((m) => m.uid === U.A.uid), "not sent to the person who did it");
check(!toAll.some((m) => m.uid === U.D.uid), "not sent to someone who switched notifications off");
console.log("   message:", toAll[0]?.body);

console.log("\n— Amens —");
check(!(await userCreate(U.A.token, `activity/all-A/amens/${U.A.uid}`, { uid: U.A.uid, name: "Tolu" })), "can't react to your own activity");
check(await userCreate(U.B.token, `activity/all-A/amens/${U.B.uid}`, { uid: U.B.uid, name: "Femi" }), "Femi celebrates");
await sleep(3000);
check(Number((await ownerGet("activity/all-A"))?.amens) === 1, "reaction counter = 1");
ob = await outbox();
const amenMsg = ob.find((m) => m.uid === U.A.uid && m.body.includes("celebrated"));
check(!!amenMsg, "Tolu is notified of the celebration");
console.log("   message:", amenMsg?.body);
check(await userCreate(U.C.token, `activity/all-A/amens/${U.C.uid}`, { uid: U.C.uid, name: "Grace" }), "Grace celebrates");
await sleep(3000);
check(Number((await ownerGet("activity/all-A"))?.amens) === 2, "reaction counter = 2");
check((await outbox()).filter((m) => m.uid === U.A.uid && m.body.includes("celebrated")).length === 1, "2nd reaction is grouped (no extra push)");

console.log("\n— Limits —");
check(await userCreate(U.B.token, `activity/streak-B`, act(U.B, "streak", "7")), "Femi hits a 7-day streak");
check(await userCreate(U.B.token, `activity/joined-B`, act(U.B, "joined")), "Femi broadcast #2");
check(await userCreate(U.B.token, `activity/all-B`, act(U.B, "all_three")), "Femi broadcast #3 (should be capped)");
await sleep(4000);
ob = await outbox();
const fromB = ob.filter((m) => /Femi/.test(m.body) && !/celebrated you|hyped your|waved at you/.test(m.body));
check(!fromB.some((m) => m.body.includes("completed all three")), "one person can trigger at most 2 broadcasts a day");
const perPerson = {};
ob.filter((m) => !/celebrated you|hyped your|waved at you|cheered your|inspired by your|praying with you/.test(m.body)).forEach((m) => (perPerson[m.uid] = (perPerson[m.uid] || 0) + 1));
check(Object.values(perPerson).every((n) => n <= 3), `nobody gets more than 3 community pushes a day (${JSON.stringify(Object.values(perPerson))})`);

console.log("\n— Daily nudge —");
await ownerSet("settings/app", { community: { enabled: true, maxPerDay: 10, quietStart: "03:00", quietEnd: "03:01", nudges: true, amenMaxPerDay: 5 } });
check(await userCreate(U.C.token, `activity/dev-C`, act(U.C, "devotional")), "Grace reads the devotional");
const before = (await outbox()).length;
await ownerSet(`_test/n${stamp}`, { kind: "devotional" });
await sleep(4000);
const nudges = (await outbox()).slice(0).filter((m) => m.body.includes("read today's Dear Christlike"));
check(nudges.length >= 1, `nudge sent (${nudges.length})`);
check(!nudges.some((m) => m.uid === U.A.uid || m.uid === U.C.uid), "not sent to people who already read it");
console.log("   message:", nudges[0]?.body, ` (outbox grew ${before} → ${(await outbox()).length})`);

console.log("\n— Quiet hours —");
const now = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
const [h, m] = now.split(":").map(Number);
const start = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
const end = `${String((h + 1) % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
await ownerSet("settings/app", { community: { enabled: true, maxPerDay: 10, quietStart: start, quietEnd: end, nudges: true, amenMaxPerDay: 5 } });
const n0 = (await outbox()).length;
check(await userCreate(U.C.token, `activity/all-C`, act(U.C, "all_three")), "Grace completes all three during quiet hours");
await sleep(3000);
check((await outbox()).length === n0, "nothing sent during quiet hours");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
