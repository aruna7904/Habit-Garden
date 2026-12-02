const BASE = "http://localhost:3000";
let p = 0, f = 0;

function assert(label, cond) {
  if (cond) { console.log(`  ✓  ${label}`); p++; }
  else       { console.error(`  ✗  FAIL: ${label}`); f++; }
}

async function api(method, path, body, cookie) {
  const headers = { "Content-Type": "application/json" };
  if (cookie) headers["Cookie"] = cookie;
  const res  = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* empty */ }
  return { status: res.status, body: json };
}

// ── Setup ─────────────────────────────────────────────────────────────────────
const ts    = Date.now();
const email = `habits_${ts}@example.com`;
const reg   = await fetch(`${BASE}/api/auth/register`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Habit User", email, password: "TestPass123!" }),
});
const setCookie  = reg.headers.get("set-cookie") ?? "";
const tokenMatch = setCookie.match(/hg_token=([^;]+)/);
const cookie     = tokenMatch ? `hg_token=${tokenMatch[1]}` : "";

// ── POST /api/habits ──────────────────────────────────────────────────────────
console.log("\n── POST /api/habits ──────────────────────────────────────");

const c1 = await api("POST", "/api/habits", {
  name: "Morning Run", category: "Fitness", frequency: "Daily", dailyGoal: 1,
}, cookie);
assert("201 on valid create",           c1.status === 201);
assert("returns habit object",          c1.body?.habit != null);
assert("habit has id",                  c1.body?.habit?.id != null);
assert("habit name correct",            c1.body?.habit?.name === "Morning Run");
assert("habit category correct",        c1.body?.habit?.category === "Fitness");
assert("habit frequency correct",       c1.body?.habit?.frequency === "Daily");
const habit1 = c1.body?.habit;

const c2 = await api("POST", "/api/habits", {
  name: "Read 20 Pages", category: "Learning", frequency: "Daily",
}, cookie);
assert("201 on second habit",           c2.status === 201);
const habit2 = c2.body?.habit;

// Validation failure
const cv = await api("POST", "/api/habits", { name: "", category: "Fitness" }, cookie);
assert("400 on empty name",             cv.status === 400);

// No auth
const cna = await api("POST", "/api/habits", { name: "Test", category: "Other" });
assert("401 without auth",              cna.status === 401);

// ── GET /api/habits ───────────────────────────────────────────────────────────
console.log("\n── GET /api/habits ───────────────────────────────────────");

const g1 = await api("GET", "/api/habits", null, cookie);
assert("200 on list",                   g1.status === 200);
assert("returns array",                 Array.isArray(g1.body?.habits));
assert("has 2 habits",                  g1.body?.habits?.length === 2);
assert("habits have completedToday",    g1.body?.habits?.[0]?.completedToday === false);
assert("habits have currentStreak",     typeof g1.body?.habits?.[0]?.currentStreak === "number");

// ── GET /api/habits/[id] ──────────────────────────────────────────────────────
console.log("\n── GET /api/habits/[id] ──────────────────────────────────");

const g2 = await api("GET", `/api/habits/${habit1.id}`, null, cookie);
assert("200 on single fetch",           g2.status === 200);
assert("returns correct habit",         g2.body?.habit?.id === habit1.id);

const g404 = await api("GET", "/api/habits/nonexistent-id", null, cookie);
assert("404 on unknown id",             g404.status === 404);

// ── PATCH /api/habits/[id] ────────────────────────────────────────────────────
console.log("\n── PATCH /api/habits/[id] ────────────────────────────────");

const p1 = await api("PATCH", `/api/habits/${habit1.id}`, {
  name: "Evening Run", category: "Health",
}, cookie);
assert("200 on update",                 p1.status === 200);
assert("name updated",                  p1.body?.habit?.name     === "Evening Run");
assert("category updated",              p1.body?.habit?.category === "Health");

// ── POST /api/habits/[id]/complete ────────────────────────────────────────────
console.log("\n── POST /api/habits/[id]/complete ────────────────────────");

const comp1 = await api("POST", `/api/habits/${habit1.id}/complete`, null, cookie);
assert("200 on complete",               comp1.status === 200);
assert("xpGained = 10",                 comp1.body?.xpGained  === 10);
assert("totalXP = 10",                  comp1.body?.totalXP   === 10);
assert("level = 1",                     comp1.body?.level     === 1);
assert("currentStreak = 1",             comp1.body?.currentStreak === 1);
assert("newAchievements is array",      Array.isArray(comp1.body?.newAchievements));
assert("first-seed achievement earned", comp1.body?.newAchievements?.some(
  (a) => a === "First Seed"
));

// Idempotency: complete again
const comp1b = await api("POST", `/api/habits/${habit1.id}/complete`, null, cookie);
assert("200 on duplicate complete",     comp1b.status === 200);
assert("xpGained = 0 on duplicate",    comp1b.body?.xpGained === 0);

// Complete habit2 → triggers 100% daily bonus
const comp2 = await api("POST", `/api/habits/${habit2.id}/complete`, null, cookie);
assert("200 on second complete",        comp2.status === 200);
assert("dailyBonus = true at 100%",     comp2.body?.dailyBonus === true);
assert("totalXP = 40 (10+10+20)",       comp2.body?.totalXP  === 40);
assert("Perfect Day achievement",       comp2.body?.newAchievements?.some(
  (a) => a === "Perfect Day"
));

// ── GET habits list reflects completions ──────────────────────────────────────
console.log("\n── Completion state reflected in list ────────────────────");

const g3 = await api("GET", "/api/habits", null, cookie);
assert("habit1 completedToday = true",  g3.body?.habits?.find((h) => h.id === habit1.id)?.completedToday === true);
assert("habit2 completedToday = true",  g3.body?.habits?.find((h) => h.id === habit2.id)?.completedToday === true);

// ── DELETE /api/habits/[id]/complete (undo) ───────────────────────────────────
console.log("\n── DELETE /api/habits/[id]/complete (undo) ──────────────");

const undo1 = await api("DELETE", `/api/habits/${habit1.id}/complete`, null, cookie);
assert("200 on undo",                   undo1.status === 200);
assert("XP deducted on undo",           undo1.body?.totalXP < 40);
assert("dailyBonusReversed = true",     undo1.body?.dailyBonusReversed === true);

const g4 = await api("GET", "/api/habits", null, cookie);
assert("habit1 completedToday = false after undo",
  g4.body?.habits?.find((h) => h.id === habit1.id)?.completedToday === false);

// ── Cross-user isolation ──────────────────────────────────────────────────────
console.log("\n── Cross-user isolation ──────────────────────────────────");

const ts2    = Date.now();
const email2 = `habits2_${ts2}@example.com`;
const reg2   = await fetch(`${BASE}/api/auth/register`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Other User", email: email2, password: "TestPass123!" }),
});
const setCookie2  = reg2.headers.get("set-cookie") ?? "";
const tokenMatch2 = setCookie2.match(/hg_token=([^;]+)/);
const cookie2     = tokenMatch2 ? `hg_token=${tokenMatch2[1]}` : "";

// User2 tries to access User1's habit
const cross = await api("GET", `/api/habits/${habit1.id}`, null, cookie2);
assert("403 when accessing another user's habit", cross.status === 403);

// User2 tries to complete User1's habit
const crossComp = await api("POST", `/api/habits/${habit1.id}/complete`, null, cookie2);
assert("403 when completing another user's habit", crossComp.status === 403);

// User2 habits list is empty
const g5 = await api("GET", "/api/habits", null, cookie2);
assert("User2 habit list is empty",     g5.body?.habits?.length === 0);

// ── DELETE /api/habits/[id] ───────────────────────────────────────────────────
console.log("\n── DELETE /api/habits/[id] ───────────────────────────────");

const del1 = await api("DELETE", `/api/habits/${habit2.id}`, null, cookie);
assert("200 on delete",                 del1.status === 200);

const g6 = await api("GET", "/api/habits", null, cookie);
assert("habit count is 1 after delete", g6.body?.habits?.length === 1);

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n  Passed: ${p}`);
console.log(`  Failed: ${f}`);
if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
else         { console.log("\n✅ All tests passed"); }
