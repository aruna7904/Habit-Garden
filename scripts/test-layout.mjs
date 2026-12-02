/**
 * Layout shell integration tests.
 * Verifies the sidebar navigation, top-bar, and all stub pages render correctly.
 */
const BASE = "http://localhost:3000";
let p = 0, f = 0;

function assert(label, cond) {
  if (cond) { console.log(`  ✓  ${label}`); p++; }
  else       { console.error(`  ✗  FAIL: ${label}`); f++; }
}

// ── Register a fresh test user ────────────────────────────────────────────────
const ts    = Date.now();
const email = `layout_${ts}@example.com`;
const reg   = await fetch(`${BASE}/api/auth/register`, {
  method:  "POST",
  headers: { "Content-Type": "application/json" },
  body:    JSON.stringify({ name: "Layout Tester", email, password: "TestPass123!" }),
});
const setCookie  = reg.headers.get("set-cookie") ?? "";
const tokenMatch = setCookie.match(/hg_token=([^;]+)/);
const cookie     = tokenMatch ? `hg_token=${tokenMatch[1]}` : "";
assert("Test user registered",  reg.status === 201);
assert("Auth cookie received",  cookie.length > 0);

// ── Helper: fetch a page with the auth cookie ─────────────────────────────────
async function getPage(path) {
  const res  = await fetch(`${BASE}${path}`, {
    redirect: "manual",
    headers:  { Cookie: cookie },
  });
  const html = res.status === 200 ? await res.text() : "";
  return { status: res.status, html };
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
console.log("\n── /dashboard ────────────────────────────────────────────");
const dash = await getPage("/dashboard");
assert("returns 200",                        dash.status === 200);
assert("contains Habit Garden brand",        dash.html.includes("Habit Garden"));
assert("contains nav link: Dashboard",       dash.html.includes("Dashboard"));
assert("contains nav link: My Habits",       dash.html.includes("My Habits"));
assert("contains nav link: Garden",          dash.html.includes("Garden"));
assert("contains nav link: Progress",        dash.html.includes("Progress"));
assert("contains nav link: Achievements",    dash.html.includes("Achievements"));
assert("contains nav link: Profile",         dash.html.includes("Profile"));
assert("contains nav link: Settings",        dash.html.includes("Settings"));
assert("shows user name in TopBar",          dash.html.includes("Layout Tester"));
assert("shows Level in TopBar",              dash.html.includes("Lv") && dash.html.includes(">1<"));
assert("shows Log Out button",               dash.html.includes("Log Out"));

// ── Stub pages ─────────────────────────────────────────────────────────────────
console.log("\n── Stub pages ────────────────────────────────────────────");
const stubs = [
  { path: "/habits",       label: "My Habits" },
  { path: "/garden",       label: "Virtual Garden" },
  { path: "/progress",     label: "Progress" },
  { path: "/achievements", label: "Achievements" },
  { path: "/profile",      label: "Profile" },
  { path: "/settings",     label: "Settings" },
];
for (const { path, label } of stubs) {
  const r = await getPage(path);
  assert(`${path} returns 200`,           r.status === 200);
  assert(`${path} renders sidebar`,       r.html.includes("Habit Garden"));
  assert(`${path} has page title: ${label}`, r.html.includes(label));
}

// ── Unauthenticated access to any protected page → redirect ──────────────────
console.log("\n── Auth protection ───────────────────────────────────────");
for (const path of ["/dashboard", "/habits", "/garden", "/progress", "/achievements"]) {
  const res = await fetch(`${BASE}${path}`, { redirect: "manual" });
  assert(`${path} without cookie → redirect`, res.status === 307 || res.status === 302 || res.status === 308);
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n  Passed: ${p}`);
console.log(`  Failed: ${f}`);
if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
else         { console.log("\n✅ All tests passed"); }
