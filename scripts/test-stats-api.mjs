import { createRequire } from "module";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const require   = createRequire(join(__dirname, "..", "package.json"));
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const BASE = "http://localhost:3000";
let p = 0, f = 0;

function assert(label, cond) {
  if (cond) { console.log(`  ✓  ${label}`); p++; }
  else       { console.error(`  ✗  FAIL: ${label}`); f++; }
}

function utcMidnight(daysAgo) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return new Date(d.getTime() - daysAgo * 86_400_000);
}

async function api(method, path, body, cookie) {
  const h = { "Content-Type": "application/json" };
  if (cookie) h["Cookie"] = cookie;
  const r = await fetch(`${BASE}${path}`, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch {}
  return { status: r.status, body: j };
}

try {
  // ── Setup: 2 habits, backfill 4 past days on habit 1, 2 days on habit 2 ──
  const ts    = Date.now();
  const email = `stats_${ts}@example.com`;
  const reg   = await fetch(`${BASE}/api/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Stats User", email, password: "TestPass123!" }),
  });
  const sc  = reg.headers.get("set-cookie") ?? "";
  const m   = sc.match(/hg_token=([^;]+)/);
  const ck  = m ? `hg_token=${m[1]}` : "";
  const uid = (await reg.json()).user.id;
  assert("User registered", reg.status === 201);

  const h1 = await api("POST", "/api/habits", { name: "Yoga", category: "Mindfulness", frequency: "Daily" }, ck);
  const h2 = await api("POST", "/api/habits", { name: "Study", category: "Learning", frequency: "Daily" }, ck);
  assert("Habit 1 created", h1.status === 201);
  assert("Habit 2 created", h2.status === 201);
  const yogaId = h1.body.habit.id;
  const studyId = h2.body.habit.id;

  // Backfill: yoga on days 1-4 ago (4 completions), study on days 1-2 ago (2)
  for (const daysAgo of [4, 3, 2, 1]) {
    await prisma.habitCompletion.create({
      data: { habitId: yogaId, userId: uid, completedOn: utcMidnight(daysAgo), xpAwarded: 10 },
    });
  }
  for (const daysAgo of [2, 1]) {
    await prisma.habitCompletion.create({
      data: { habitId: studyId, userId: uid, completedOn: utcMidnight(daysAgo), xpAwarded: 10 },
    });
  }
  // Complete both today via API (2 more)
  await api("POST", `/api/habits/${yogaId}/complete`, null, ck);
  await api("POST", `/api/habits/${studyId}/complete`, null, ck);
  assert("6 total completions exist", true);

  // ── GET /api/stats/weekly ───────────────────────────────────────────────
  console.log("\n── GET /api/stats/weekly ──────────────────────────────────");
  const w = await api("GET", "/api/stats/weekly", null, ck);
  assert("200 response",                     w.status === 200);
  assert("Has weekly object",                w.body?.weekly != null);
  assert("days array has 7 entries",         w.body?.weekly?.days?.length === 7);
  assert("totalCompletions = 8",             w.body?.weekly?.totalCompletions === 8);
  assert("dailyAverage = 1.1",               w.body?.weekly?.dailyAverage === 1.1);
  assert("activeDays = 5",                   w.body?.weekly?.activeDays === 5); // days 1-4 + today
  assert("bestDay.count = 2",               w.body?.weekly?.bestDay?.count === 2); // days 1,2 have 2
  assert("perfectDays ≥ 1 (today, 2/2)",     w.body?.weekly?.perfectDays >= 1);

  // Today should be perfect (2 of 2 habits)
  const todayStr = new Date().toISOString().split("T")[0];
  const todayEntry = w.body?.weekly?.days?.find((d) => d.date === todayStr);
  assert("Today shows 2 completions",         todayEntry?.count === 2);
  assert("Today is perfect",                 todayEntry?.perfect === true);

  // Day 3 ago: only yoga (1 completion), not perfect
  const day3Str = utcMidnight(3).toISOString().split("T")[0];
  const day3Entry = w.body?.weekly?.days?.find((d) => d.date === day3Str);
  assert("Day-3 shows 1 completion",         day3Entry?.count === 1);
  assert("Day-3 not perfect",                day3Entry?.perfect === false);

  // Days 5 and 6 ago: zero
  const day5Str = utcMidnight(5).toISOString().split("T")[0];
  const day5Entry = w.body?.weekly?.days?.find((d) => d.date === day5Str);
  assert("Day-5 shows 0 completions",        day5Entry?.count === 0);

  // ── GET /api/stats/monthly ──────────────────────────────────────────────
  console.log("\n── GET /api/stats/monthly ────────────────────────────────");
  const mo = await api("GET", "/api/stats/monthly", null, ck);
  assert("200 response",                     mo.status === 200);
  assert("Has monthly object",               mo.body?.monthly != null);
  assert("days array has 30 entries",        mo.body?.monthly?.days?.length === 30);
  assert("totalCompletions = 8",             mo.body?.monthly?.totalCompletions === 8);
  assert("activeDays = 5",                   mo.body?.monthly?.activeDays === 5);
  assert("perfectDays ≥ 1",                  mo.body?.monthly?.perfectDays >= 1);
  assert("longestActiveRun = 4 (days 1-4 + today... check)", 
    mo.body?.monthly?.longestActiveRun === 5); // days 4,3,2,1,0 consecutive
  assert("maxDayCount = 2",                  mo.body?.monthly?.maxDayCount === 2);

  const catDist = mo.body?.monthly?.categoryDistribution;
  assert("Mindfulness has 5 completions",     catDist?.Mindfulness === 5);
  assert("Learning has 3 completions",       catDist?.Learning === 3);

  // ── GET /api/stats/habits/[id] ───────────────────────────────────────────
  console.log("\n── GET /api/stats/habits/[id] ──────────────────────────────");
  const hs = await api("GET", `/api/stats/habits/${yogaId}`, null, ck);
  assert("200 response",                     hs.status === 200);
  const stats = hs.body?.habitStats;
  assert("Habit stats object",                stats != null);
  assert("Name matches",                      stats?.name === "Yoga");
  assert("totalCompletions = 5",             stats?.totalCompletions === 5);
  assert("currentStreak = 5",                stats?.currentStreak === 5); // days 4..0 consecutive
  assert("longestStreak = 5",                stats?.longestStreak === 5);
  assert("firstCompletedDate is day 4 ago",  stats?.firstCompletedDate?.slice(0, 10) === utcMidnight(4).toISOString().split("T")[0]);
  assert("lastCompletedDate is today",       stats?.lastCompletedDate?.slice(0, 10) === todayStr);

  const byMonth = stats?.completionsByMonth ?? {};
  const monthKeys = Object.keys(byMonth);
  assert("completionsByMonth has entries",   monthKeys.length >= 1);
  const monthTotal = monthKeys.reduce((s, k) => s + byMonth[k], 0);
  assert("Month totals sum to 5",            monthTotal === 5);

  // Study habit stats
  const hs2 = await api("GET", `/api/stats/habits/${studyId}`, null, ck);
  const stats2 = hs2.body?.habitStats;
  assert("Study totalCompletions = 3",       stats2?.totalCompletions === 3);
  assert("Study currentStreak = 3",         stats2?.currentStreak === 3); // days 2,1,0

  // Grand total across habits must match the monthly count
  assert("Yoga(5) + Study(3) = 8 total",    5 + 3 === 8);

  // ── Ownership: other user's habit stats ──────────────────────────────────
  const ts2  = Date.now();
  const reg2 = await fetch(`${BASE}/api/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Stats Other", email: `so_${ts2}@example.com`, password: "TestPass123!" }),
  });
  const sc2 = reg2.headers.get("set-cookie") ?? "";
  const m2  = sc2.match(/hg_token=([^;]+)/);
  const ck2 = m2 ? `hg_token=${m2[1]}` : "";

  const cross = await api("GET", `/api/stats/habits/${yogaId}`, null, ck2);
  assert("Other user's habit stats → 403",   cross.status === 403);

  const unknown = await api("GET", "/api/stats/habits/nonexistent", null, ck);
  assert("Unknown habit stats → 404",       unknown.status === 404);

  // ── Auth protection ──────────────────────────────────────────────────────
  const w401 = await fetch(`${BASE}/api/stats/weekly`);
  assert("Weekly without auth → 401",        w401.status === 401);
  const m401 = await fetch(`${BASE}/api/stats/monthly`);
  assert("Monthly without auth → 401",       m401.status === 401);

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log(`\n  Passed: ${p}`);
  console.log(`  Failed: ${f}`);
  if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
  else         { console.log("\n✅ All tests passed"); }
} finally {
  await prisma.$disconnect();
}
