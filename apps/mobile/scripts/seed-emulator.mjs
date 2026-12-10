// Seeds the LOCAL Firebase emulators (project "demo-zion") with a test admin.
// Never touches a real project. Test login for the dashboard:
//   email:    admin@zion.test
//   password: zion-test-1234
const AUTH = "http://127.0.0.1:9099";
const FS = "http://127.0.0.1:8080/v1/projects/demo-zion/databases/(default)/documents";
const email = "admin@zion.test";
const password = "zion-test-1234";

const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password, returnSecureToken: true }),
});
console.log("auth user:", r.ok ? "created" : (await r.json()).error?.message);

// "Bearer owner" bypasses security rules on the emulator only.
const a = await fetch(`${FS}/admins/${email}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json", Authorization: "Bearer owner" },
  body: JSON.stringify({ fields: { name: { stringValue: "Test Admin" } } }),
});
console.log("admin doc:", a.ok ? "written" : await a.text());
