const BASE = "http://localhost:3000";
let p = 0, f = 0;

function assert(label, cond) {
  if (cond) { console.log(`  ✓  ${label}`); p++; }
  else       { console.error(`  ✗  FAIL: ${label}`); f++; }
}

async function api(method, path, body, cookie) {
  const h = { "Content-Type": "application/json" };
  if (cookie) h["Cookie"] = cookie;
  const r = await fetch(`${BASE}${path}`, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch {}
  return { status: r.status, body: j };
}

// ── Setup ─────────────────────────────────────────────────────────────────────
const ts    = Date.now();
const email = `prof_${ts}@example.com`;
const reg   = await fetch(`${BASE}/api/auth/register`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Profile User", email, password: "OldPass123!" }),
});
const sc  = reg.headers.get("set-cookie") ?? "";
const m   = sc.match(/hg_token=([^;]+)/);
const ck  = m ? `hg_token=${m[1]}` : "";
assert("User registered", reg.status === 201);

// ── PATCH /api/profile ────────────────────────────────────────────────────────
console.log("\n── PATCH /api/profile ────────────────────────────────────");

// Update name
const p1 = await api("PATCH", "/api/profile", { name: "Updated Name" }, ck);
assert("200 on name update",              p1.status === 200);
assert("name updated in response",        p1.body?.user?.name === "Updated Name");
assert("email unchanged",                 p1.body?.user?.email === email);
assert("passwordHash not exposed",        p1.body?.user?.passwordHash == null);

// Update avatarColour
const p2 = await api("PATCH", "/api/profile", { avatarColour: "#3b82f6" }, ck);
assert("200 on colour update",            p2.status === 200);
assert("avatarColour updated",            p2.body?.user?.avatarColour === "#3b82f6");

// Update both together
const p3 = await api("PATCH", "/api/profile", { name: "Final Name", avatarColour: "#ef4444" }, ck);
assert("200 on combined update",          p3.status === 200);
assert("name + colour both updated",      p3.body?.user?.name === "Final Name" && p3.body?.user?.avatarColour === "#ef4444");

// No fields — should return current user
const p4 = await api("PATCH", "/api/profile", {}, ck);
assert("200 on empty update",             p4.status === 200);
assert("user returned unchanged",         p4.body?.user?.name === "Final Name");

// Invalid colour
const p5 = await api("PATCH", "/api/profile", { avatarColour: "not-a-hex" }, ck);
assert("400 on invalid hex colour",       p5.status === 400);

// Short name
const p6 = await api("PATCH", "/api/profile", { name: "X" }, ck);
assert("400 on name too short",           p6.status === 400);

// No auth
const p7 = await api("PATCH", "/api/profile", { name: "Hacker" });
assert("401 without auth",               p7.status === 401);

// Verify persisted via /api/auth/me
const me = await api("GET", "/api/auth/me", null, ck);
assert("/me reflects updated name",       me.body?.user?.name === "Final Name");

// ── PATCH /api/profile/password ───────────────────────────────────────────────
console.log("\n── PATCH /api/profile/password ───────────────────────────");

// Wrong current password
const pw1 = await api("PATCH", "/api/profile/password", {
  currentPassword: "WrongPass!", newPassword: "NewPass456!", confirmPassword: "NewPass456!",
}, ck);
assert("400 on wrong current password",   pw1.status === 400);
assert("Error message mentions incorrect", pw1.body?.error?.toLowerCase().includes("incorrect"));

// Mismatched confirm
const pw2 = await api("PATCH", "/api/profile/password", {
  currentPassword: "OldPass123!", newPassword: "NewPass456!", confirmPassword: "DifferentPass!",
}, ck);
assert("400 on password mismatch",        pw2.status === 400);

// New password too short
const pw3 = await api("PATCH", "/api/profile/password", {
  currentPassword: "OldPass123!", newPassword: "short", confirmPassword: "short",
}, ck);
assert("400 on new password too short",   pw3.status === 400);

// Valid change
const pw4 = await api("PATCH", "/api/profile/password", {
  currentPassword: "OldPass123!", newPassword: "NewPass456!", confirmPassword: "NewPass456!",
}, ck);
assert("200 on valid password change",    pw4.status === 200);
assert("success message returned",        pw4.body?.message?.includes("successfully"));

// Can log in with new password
const login1 = await api("POST", "/api/auth/login", { email, password: "NewPass456!" });
assert("Login works with new password",   login1.status === 200);

// Cannot log in with old password
const login2 = await api("POST", "/api/auth/login", { email, password: "OldPass123!" });
assert("Login fails with old password",   login2.status === 401);

// No auth
const pw5 = await api("PATCH", "/api/profile/password", { currentPassword: "x", newPassword: "yyyyyyyy", confirmPassword: "yyyyyyyy" });
assert("401 without auth on password",    pw5.status === 401);

// ── /profile page SSR ─────────────────────────────────────────────────────────
console.log("\n── /profile page (SSR) ───────────────────────────────────");
const page = await fetch(`${BASE}/profile`, { redirect: "manual", headers: { Cookie: ck } });
assert("Returns 200",                     page.status === 200);
const html = await page.text();
assert("Page heading present",            html.includes("My Profile"));
assert("Name displayed",                  html.includes("Final Name"));
assert("Email displayed",                 html.includes(email));
assert("Level stat shown",                html.includes("Level"));
assert("Total XP shown",                  html.includes("Total XP"));
assert("Member since shown",              html.includes("Member since"));
assert("Avatar picker section",           html.includes("Avatar Colour"));
assert("Save Changes button",             html.includes("Save Changes"));
assert("Sidebar renders",                 html.includes("Habit Garden"));

// ── /settings page SSR ────────────────────────────────────────────────────────
console.log("\n── /settings page (SSR) ──────────────────────────────────");
const settingsPage = await fetch(`${BASE}/settings`, { redirect: "manual", headers: { Cookie: ck } });
assert("Returns 200",                     settingsPage.status === 200);
const sHtml = await settingsPage.text();
assert("Settings heading present",        sHtml.includes("Settings"));
assert("Account Info section",            sHtml.includes("Account Info"));
assert("Change Password section",         sHtml.includes("Change Password"));
assert("User name in account info",       sHtml.includes("Final Name"));
assert("Email in account info",           sHtml.includes(email));
assert("Password fields present",         sHtml.includes("Current Password") && sHtml.includes("New Password"));

// ── Auth protection ───────────────────────────────────────────────────────────
const noProfile  = await fetch(`${BASE}/profile`,  { redirect: "manual" });
const noSettings = await fetch(`${BASE}/settings`, { redirect: "manual" });
assert("Profile unauthenticated → redirect",  noProfile.status === 307 || noProfile.status === 302);
assert("Settings unauthenticated → redirect", noSettings.status === 307 || noSettings.status === 302);

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n  Passed: ${p}`);
console.log(`  Failed: ${f}`);
if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
else         { console.log("\n✅ All tests passed"); }
