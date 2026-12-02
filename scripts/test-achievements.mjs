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

async function api(method, path, body, cookie) {
  const h = { "Content-Type": "application/json" };
  if (cookie) h["Cookie"] = cookie;
  const r = await fetch(`${BASE}${path}`, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch {}
  return { status: r.status, body: j };
}

function utcMidnight(daysAgo) {
  const d = new Date(); d.setUTCHours(0,0,0,0);
  return new Date(d.getTime() - daysAgo * 86_400_000);
}

try {
  // ── Setup: register + 1 habit + complete it ──────────────────────────────
  const ts    = Date.now();
  const email = `ach_${ts}@example.com`;
  const reg   = await fetch(`${BASE}/api/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Ach User", email, password: "TestPass123!" }),
  });
  const sc  = reg.headers.get("set-cookie") ?? "";
  const m   = sc.match(/hg_token=([^;]+)/);
  const ck  = m ? `hg_token=${m[1]}` : "";
  const uid = (await reg.json()).user.id;
  assert("User registered", reg.status === 201);

  const h1  = await api("POST", "/api/habits", { name: "Meditate", category: "Mindfulness", frequency: "Daily" }, ck);
  const hid = h1.body.habit.id;
  assert("Habit created", h1.status === 201);

  // Complete habit today → earns "first-seed" + "perfect-day"
  const comp = await api("POST", `/api/habits/${hid}/complete`, null, ck);
  assert("Habit completed",           comp.status === 200);
  assert("first-seed earned via API", comp.body?.newAchievements?.some((a) => a === "First Seed"));
  assert("Perfect Day earned via API",comp.body?.newAchievements?.some((a) => a === "Perfect Day"));

  // ── GET /api/achievements ─────────────────────────────────────────────────
  console.log("\n── GET /api/achievements ────────────────────────────────");
  const ach = await api("GET", "/api/achievements", null, ck);
  assert("200 response",                     ach.status === 200);
  assert("Has achievements array",           Array.isArray(ach.body?.achievements));
  assert("Has earnedCount",                  typeof ach.body?.earnedCount === "number");
  assert("Has totalCount",                   typeof ach.body?.totalCount  === "number");
  assert("totalCount = 10 (not 15)",         ach.body?.totalCount === 10);  // milestone markers excluded
  assert("earnedCount = 2",                  ach.body?.earnedCount === 2);  // first-seed + all-daily

  // No streak-milestone entries in the public list
  const hasMarkers = ach.body?.achievements?.some((a) => a.slug?.startsWith("streak-milestone-"));
  assert("Milestone markers excluded",       !hasMarkers);

  // Achievement shape
  const firstSeed = ach.body?.achievements?.find((a) => a.slug === "first-seed");
  assert("first-seed found",                 firstSeed != null);
  assert("first-seed earned = true",         firstSeed?.earned === true);
  assert("first-seed earnedAt is set",       firstSeed?.earnedAt != null);
  assert("Achievement has icon",             firstSeed?.icon != null);
  assert("Achievement has condition",        firstSeed?.condition != null);

  // Unearned achievement
  const growing = ach.body?.achievements?.find((a) => a.slug === "streak-week");
  assert("streak-week not yet earned",       growing?.earned === false);
  assert("streak-week earnedAt = null",      growing?.earnedAt === null);

  // ── Trigger more achievements ──────────────────────────────────────────
  console.log("\n── After more completions ───────────────────────────────");

  // Backfill 4 more days → 5 total completions (green-beginner)
  const h2 = await api("POST", "/api/habits", { name: "Run", category: "Fitness", frequency: "Daily" }, ck);
  const h3 = await api("POST", "/api/habits", { name: "Read", category: "Learning", frequency: "Daily" }, ck);
  const h4 = await api("POST", "/api/habits", { name: "Journal", category: "Other", frequency: "Daily" }, ck);
  const h5 = await api("POST", "/api/habits", { name: "Walk", category: "Fitness", frequency: "Daily" }, ck);

  // Complete 4 of the new habits today (total 5 completions today)
  const comp2 = await api("POST", `/api/habits/${h2.body.habit.id}/complete`, null, ck);
  assert("Habit 2 completed", comp2.status === 200);
  const comp3 = await api("POST", `/api/habits/${h3.body.habit.id}/complete`, null, ck);
  assert("Habit 3 completed", comp3.status === 200);
  const comp4 = await api("POST", `/api/habits/${h4.body.habit.id}/complete`, null, ck);
  assert("Habit 4 completed", comp4.status === 200);
  const comp5 = await api("POST", `/api/habits/${h5.body.habit.id}/complete`, null, ck);
  assert("Habit 5 completed", comp5.status === 200);

  // green-beginner requires 5 total completions ever
  const ach2 = await api("GET", "/api/achievements", null, ck);
  const greenBeg = ach2.body?.achievements?.find((a) => a.slug === "green-beginner");
  assert("green-beginner earned at 5 completions", greenBeg?.earned === true);

  // habit-10 requires creating 10 habits — not yet (5 habits)
  const habit10 = ach2.body?.achievements?.find((a) => a.slug === "habit-10");
  assert("habit-10 not yet earned",          habit10?.earned === false);

  // ── /achievements page SSR ────────────────────────────────────────────────
  console.log("\n── /achievements page (SSR) ─────────────────────────────");
  const page = await fetch(`${BASE}/achievements`, { redirect: "manual", headers: { Cookie: ck } });
  assert("Returns 200",                      page.status === 200);
  const html = await page.text();

  assert("Page heading present",             html.includes("Achievement"));
  assert("Earned section shown",             html.includes("Earned"));
  assert("Locked section shown",             html.includes("Locked"));
  assert("First Seed name rendered",         html.includes("First Seed"));
  assert("Perfect Day name rendered",        html.includes("Perfect Day"));
  assert("Green Beginner name rendered",     html.includes("Green Beginner"));
  assert("Progress bar present",             html.includes("earned"));
  assert("Growing Strong shown as locked",   html.includes("Growing Strong"));
  assert("Sidebar renders",                  html.includes("Habit Garden"));
  assert("Milestone-bonus slugs absent",     !html.includes("streak-milestone-"));

  // ── No duplication: completing same habit twice doesn't duplicate ach ──
  console.log("\n── No duplicate achievements ─────────────────────────────");
  const beforeCount = ach2.body?.earnedCount;
  await api("POST", `/api/habits/${hid}/complete`, null, ck); // idempotent
  const ach3 = await api("GET", "/api/achievements", null, ck);
  assert("earnedCount unchanged after duplicate",  ach3.body?.earnedCount === beforeCount);

  // ── Auth protection ─────────────────────────────────────────────────────
  const noAuth = await api("GET", "/api/achievements");
  assert("No auth → 401",                    noAuth.status === 401);
  const noAuthPage = await fetch(`${BASE}/achievements`, { redirect: "manual" });
  assert("Unauthenticated page → redirect",  noAuthPage.status === 307 || noAuthPage.status === 302);

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log(`\n  Passed: ${p}`);
  console.log(`  Failed: ${f}`);
  if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
  else         { console.log("\n✅ All tests passed"); }
} finally {
  await prisma.$disconnect();
}
