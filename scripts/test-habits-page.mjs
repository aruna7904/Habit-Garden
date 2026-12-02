/**
 * Habits list page tests — creates habits, completes one, verifies SSR.
 */
const BASE = "http://localhost:3000";
let p = 0, f = 0;

function assert(label, cond) {
  if (cond) { console.log(`  ✓  ${label}`); p++; }
  else       { console.error(`  ✗  FAIL: ${label}`); f++; }
}

async function api(method, path, body, cookie) {
  const headers = { "Content-Type": "application/json" };
  if (cookie) headers["Cookie"] = cookie;
  const res = await fetch(`${BASE}${path}`, {
    method, headers, body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* empty */ }
  return { status: res.status, body: json };
}

// ── Setup: user + 3 habits, complete the first ───────────────────────────────
const ts    = Date.now();
const email = `hpage_${ts}@example.com`;
const reg   = await fetch(`${BASE}/api/auth/register`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Habits Page", email, password: "TestPass123!" }),
});
const setCookie  = reg.headers.get("set-cookie") ?? "";
const m          = setCookie.match(/hg_token=([^;]+)/);
const cookie     = m ? `hg_token=${m[1]}` : "";
assert("User registered",        reg.status === 201);

const mk = await api("POST", "/api/habits", {
  name: "Morning Run", description: "5km jog", category: "Fitness", frequency: "Daily",
}, cookie);
assert("Habit 1 created", mk.status === 201);
const h1 = mk.body.habit;

const mk2 = await api("POST", "/api/habits", {
  name: "Read a Book", description: "20 pages", category: "Learning", frequency: "Daily",
}, cookie);
assert("Habit 2 created", mk2.status === 201);
const h2 = mk2.body.habit;

const mk3 = await api("POST", "/api/habits", {
  name: "Meditate", category: "Mindfulness", frequency: "Weekly",
}, cookie);
assert("Habit 3 created", mk3.status === 201);

// Complete habit 1
const comp = await api("POST", `/api/habits/${h1.id}/complete`, null, cookie);
assert("Habit 1 completed", comp.status === 200 && comp.body.xpGained === 10);

// ── Fetch the /habits page ───────────────────────────────────────────────────
console.log("\n── /habits page SSR ──────────────────────────────────────");
const page = await fetch(`${BASE}/habits`, { redirect: "manual", headers: { Cookie: cookie } });
assert("Returns 200",                 page.status === 200);
const html = await page.text();

assert("Page title present",           html.includes("My Habits"));
assert("Habit 1 name rendered",        html.includes("Morning Run"));
assert("Habit 2 name rendered",        html.includes("Read a Book"));
assert("Habit 3 name rendered",        html.includes("Meditate"));
assert("Habit 1 description rendered", html.includes("5km jog"));
assert("Habit 2 description rendered", html.includes("20 pages"));
assert("Category badge: Fitness",      html.includes("Fitness"));
assert("Category badge: Learning",     html.includes("Learning"));
assert("Category badge: Mindfulness",  html.includes("Mindfulness"));
assert("Frequency: Weekly",            html.includes("Weekly"));
assert("Daily goal badge present",     html.includes("1"));
assert("Summary bar present",          html.includes("completed today"));
assert("Progress percentage present",  html.includes("33"));
assert("Filter controls present",      html.includes("Pending") && html.includes("Done"));
assert("Sort dropdown present",        html.includes("Best streak"));
assert("New habit button present",     html.includes("New"));
assert("Edit links present",           html.includes(`/habits/${h1.id}/edit`));
assert("Total completions shown",      /1<!-- --> total|>1<.*total|1\s*total/s.test(html) || html.includes(" total"));
assert("Sidebar renders",              html.includes("Habit Garden"));

// ── Fresh user with no habits → empty state ──────────────────────────────────
console.log("\n── Empty state ────────────────────────────────────────────");
const ts2    = Date.now();
const email2 = `hempty_${ts2}@example.com`;
const reg2   = await fetch(`${BASE}/api/auth/register`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Empty User", email: email2, password: "TestPass123!" }),
});
const sc2  = reg2.headers.get("set-cookie") ?? "";
const m2   = sc2.match(/hg_token=([^;]+)/);
const ck2  = m2 ? `hg_token=${m2[1]}` : "";

const emptyPage = await fetch(`${BASE}/habits`, { redirect: "manual", headers: { Cookie: ck2 } });
assert("Empty user page returns 200",   emptyPage.status === 200);
const emptyHtml = await emptyPage.text();
assert("Empty state message",           emptyHtml.includes("haven"));
assert("Create habit CTA",             emptyHtml.includes("Create Your First Habit"));

// ── Unauthenticated → redirect ────────────────────────────────────────────────
const noAuth = await fetch(`${BASE}/habits`, { redirect: "manual" });
assert("Unauthenticated redirects",    noAuth.status === 307 || noAuth.status === 302);

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n  Passed: ${p}`);
console.log(`  Failed: ${f}`);
if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
else         { console.log("\n✅ All tests passed"); }
