/**
 * Streak + Garden + XP engine integration test.
 * Backfills 6 days of past completions directly in PostgreSQL,
 * then completes today via the API → 7-day streak milestone must fire.
 */
import { createRequire } from "module";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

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

try {
  // ── Register user + habit via API ────────────────────────────────────────
  const ts    = Date.now();
  const email = `streak_${ts}@example.com`;
  const reg   = await fetch(`${BASE}/api/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Streak Tester", email, password: "TestPass123!" }),
  });
  const setCookie  = reg.headers.get("set-cookie") ?? "";
  const m          = setCookie.match(/hg_token=([^;]+)/);
  const cookie     = m ? `hg_token=${m[1]}` : "";
  const regUser    = await reg.json();

  const hc = await fetch(`${BASE}/api/habits`, {
    method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ name: "Meditate", category: "Mindfulness", frequency: "Daily" }),
  });
  const habit = (await hc.json()).habit;
  assert("Habit created", hc.status === 201);

  const user = await prisma.user.findUnique({ where: { id: regUser.user.id } });
  assert("User found in DB", user != null);

  // ── Backfill 6 days of past completions ───────────────────────────────────
  console.log("\n── Backfilling 6 past days (days 1–6 ago) ────────────────");
  for (let daysAgo = 6; daysAgo >= 1; daysAgo--) {
    await prisma.habitCompletion.create({
      data: {
        habitId:     habit.id,
        userId:      user.id,
        completedOn: utcMidnight(daysAgo),
        xpAwarded:   10,
      },
    });
  }
  assert("6 backfilled completions inserted", true);

  // ── Complete today via API ───────────────────────────────────────────────
  console.log("\n── Completing today via API (7th day) ─────────────────────");
  const comp = await fetch(`${BASE}/api/habits/${habit.id}/complete`, {
    method: "POST", headers: { Cookie: cookie },
  });
  const result = await comp.json();

  assert("200 on complete",          comp.status === 200);
  assert("currentStreak = 7",         result.currentStreak === 7);
  assert("streakBonus fired",        result.streakBonus === true);
  assert("dailyBonus fired (100% of 1 habit)", result.dailyBonus === true);
  assert("xpGained = 80 (10+50+20)", result.xpGained === 80);
  assert("totalXP = 80",             result.totalXP === 80);
  assert("level = 1",                result.level === 1);
  assert("Growing Strong earned",    result.newAchievements.includes("Growing Strong"));

  // ── Verify UserStreak in DB ───────────────────────────────────────────────
  const streak = await prisma.userStreak.findUnique({ where: { habitId: habit.id } });
  assert("DB currentStreak = 7",     streak?.currentStreak === 7);
  assert("DB longestStreak = 7",     streak?.longestStreak === 7);

  // ── Verify milestone marker claimed once ─────────────────────────────────
  console.log("\n── Milestone one-time-claim check ──────────────────────────");

  // Complete tomorrow? Can't — but simulate: create another habit and complete it.
  // The 7-day milestone is already claimed; completing a different habit today
  // must NOT re-award it (that habit's streak is only 1 anyway).

  const hc2 = await fetch(`${BASE}/api/habits`, {
    method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ name: "Journal", category: "Mindfulness", frequency: "Daily" }),
  });
  const habit2 = (await hc2.json()).habit;

  const comp2 = await fetch(`${BASE}/api/habits/${habit2.id}/complete`, {
    method: "POST", headers: { Cookie: cookie },
  });
  const r2 = await comp2.json();
  assert("2nd habit complete OK",      comp2.status === 200);
  assert("xpGained = 10 (bonus already claimed today)", r2.xpGained === 10);
  assert("totalXP = 90",              r2.totalXP === 90);

  // ── Verify garden state ──────────────────────────────────────────────────
  console.log("\n── Garden verification (XP = 70) ───────────────────────────");

  const userPlants = await prisma.userPlant.findMany({
    where:  { userId: user.id },
    include: { plant: true },
  });

  const daisy = userPlants.find((up) => up.plant.slug === "daisy");
  assert("Daisy unlocked (0 XP)",        daisy != null);
  assert("Daisy at Sprout (90 ≥ 50, < 150)", daisy?.stage === "Sprout");

  const sunflower = userPlants.find((up) => up.plant.slug === "sunflower");
  assert("Sunflower unlocked (90 ≥ 50)", sunflower != null);
  assert("Sunflower at Seed (90 < 100)",  sunflower?.stage === "Seed");

  const rose = userPlants.find((up) => up.plant.slug === "rose");
  assert("Rose NOT unlocked (70 < 100)", rose == null);

  assert("Only 2 plants unlocked",       userPlants.length === 2);

  // ── Verify DB totalXP matches ─────────────────────────────────────────────
  const finalUser = await prisma.user.findUnique({ where: { id: user.id } });
  assert("DB totalXP = 90",            finalUser?.totalXP === 90);

  // ── Verify achievements in DB ─────────────────────────────────────────────
  const earned = await prisma.userAchievement.findMany({
    where:    { userId: user.id },
    include:  { achievement: true },
  });
  const slugs = earned.map((e) => e.achievement.slug);
  assert("first-seed earned",           slugs.includes("first-seed"));
  assert("streak-week earned",          slugs.includes("streak-week"));
  assert("streak-milestone-7 marker",  slugs.includes("streak-milestone-7"));
  assert("No duplicate achievements",   new Set(slugs).size === slugs.length);

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log(`\n  Passed: ${p}`);
  console.log(`  Failed: ${f}`);
  if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
  else         { console.log("\n✅ All tests passed"); }
} finally {
  await prisma.$disconnect();
}
