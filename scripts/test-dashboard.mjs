/**
 * Dashboard page + /api/stats/daily tests.
 * Habit completion tests run after Task 11 adds the habits API.
 */
const BASE = "http://localhost:3000";
let p = 0, f = 0;

function assert(label, cond) {
  if (cond) { console.log(`  ✓  ${label}`); p++; }
  else       { console.error(`  ✗  FAIL: ${label}`); f++; }
}

// ── Setup: register user ─────────────────────────────────────────────────────
const ts    = Date.now();
const email = `dash_${ts}@example.com`;

const reg = await fetch(`${BASE}/api/auth/register`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Dash Tester", email, password: "TestPass123!" }),
});
const setCookie  = reg.headers.get("set-cookie") ?? "";
const tokenMatch = setCookie.match(/hg_token=([^;]+)/);
const cookie     = tokenMatch ? `hg_token=${tokenMatch[1]}` : "";
assert("User registered",        reg.status === 201);
assert("Auth cookie received",   cookie.length > 0);

// ── GET /api/stats/daily — fresh user ────────────────────────────────────────
console.log("\n── GET /api/stats/daily ─────────────────────────────────");
const s0 = await fetch(`${BASE}/api/stats/daily`, { headers: { Cookie: cookie } });
assert("Returns 200",                           s0.status === 200);

const d0 = await s0.json();
assert("Has stats object",                      d0.stats          != null);
assert("Has user object",                       d0.user           != null);
assert("Has weeklyData array",                  Array.isArray(d0.weeklyData));
assert("Has todayHabits array",                 Array.isArray(d0.todayHabits));
assert("Has recentAchievements array",          Array.isArray(d0.recentAchievements));
assert("Has gardenPreview array",               Array.isArray(d0.gardenPreview));
assert("weeklyData has 7 days",                 d0.weeklyData.length === 7);
assert("totalHabits = 0 (no habits yet)",       d0.stats.totalHabits    === 0);
assert("completedToday = 0",                    d0.stats.completedToday === 0);
assert("pendingToday = 0",                      d0.stats.pendingToday   === 0);
assert("completionPct = 0",                     d0.stats.completionPct  === 0);
assert("currentStreak = 0",                     d0.stats.currentStreak  === 0);
assert("user.level = 1",                        d0.user.level           === 1);
assert("user.totalXP = 0",                      d0.user.totalXP         === 0);
assert("weeklyData[0] has date field",          typeof d0.weeklyData[0].date  === "string");
assert("weeklyData[0] has label field",         typeof d0.weeklyData[0].label === "string");
assert("weeklyData[0] has count field",         typeof d0.weeklyData[0].count === "number");
assert("weeklyData[6] is today",                d0.weeklyData[6].date === new Date().toISOString().split("T")[0]);

// ── Unauthenticated /api/stats/daily → 401 ───────────────────────────────────
console.log("\n── Auth protection ───────────────────────────────────────");
const unauth = await fetch(`${BASE}/api/stats/daily`);
assert("No cookie → 401",                       unauth.status === 401);

// ── Dashboard page renders correctly ─────────────────────────────────────────
console.log("\n── Dashboard SSR ────────────────────────────────────────");
const page = await fetch(`${BASE}/dashboard`, { redirect: "manual", headers: { Cookie: cookie } });
assert("Returns 200",                           page.status === 200);

const html = await page.text();
assert("Has user name",                         html.includes("Dash Tester"));
assert("Has stat cards",                        html.includes("Total Habits"));
assert("Has completed today card",              html.includes("Done Today"));
assert("Has streak card",                       html.includes("Streak"));
assert("Has XP card",                           html.includes("Total XP"));
assert("Has today habits section",              html.includes("Today"));
assert("Has My Garden section",                 html.includes("My Garden"));
assert("Has Recent Badges section",             html.includes("Recent Badges"));
assert("Has This Week chart section",           html.includes("This Week"));
assert("Has New Habit link",                    html.includes("New Habit"));
assert("Has sidebar navigation",                html.includes("Habit Garden"));
assert("Has all nav links",                     html.includes("My Habits") && html.includes("Garden") && html.includes("Progress"));
assert("Empty state garden message",            html.includes("Complete habits to unlock"));
assert("Empty state achievements message",      html.includes("Complete habits to earn"));

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n  Passed: ${p}`);
console.log(`  Failed: ${f}`);
if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
else         { console.log("\n✅ All tests passed"); }
