/**
 * Task 22 — Full end-to-end verification checklist
 * Tests every requirement from the spec in sequence.
 */
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const require   = createRequire(join(__dirname, "..", "package.json"));
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const BASE = "http://localhost:3000";
const RESULTS = [];
let totalPass = 0, totalFail = 0;

function assert(label, cond) {
  const ok = Boolean(cond);
  RESULTS.push({ label, ok });
  if (ok) { process.stdout.write(`  ✓  ${label}\n`); totalPass++; }
  else     { process.stderr.write(`  ✗  FAIL: ${label}\n`); totalFail++; }
}

async function api(method, path, body, cookie) {
  const h = { "Content-Type": "application/json" };
  if (cookie) h["Cookie"] = cookie;
  const r = await fetch(`${BASE}${path}`, {
    method, headers: h, redirect: "manual",
    body: body ? JSON.stringify(body) : undefined,
  });
  let j = null; try { j = await r.json(); } catch {}
  return { status: r.status, body: j, headers: r.headers };
}

async function getPage(path, cookie) {
  const h = {};
  if (cookie) h["Cookie"] = cookie;
  const r = await fetch(`${BASE}${path}`, { redirect: "manual", headers: h });
  const html = r.status === 200 ? await r.text() : "";
  return { status: r.status, html };
}

function utcMidnight(daysAgo) {
  const d = new Date(); d.setUTCHours(0,0,0,0);
  return new Date(d.getTime() - daysAgo * 86_400_000);
}

try {
  // ══════════════════════════════════════════════════════════════════════════
  console.log("\n╔══════════════════════════════════════════════════════╗");
  console.log(  "║   HABIT GARDEN — E2E VERIFICATION (Task 22)         ║");
  console.log(  "╚══════════════════════════════════════════════════════╝");

  // ── 1. AUTH ───────────────────────────────────────────────────────────────
  console.log("\n【1】 Authentication");

  const ts    = Date.now();
  const EMAIL = `e2e_${ts}@example.com`;
  const PASS  = "E2ePass123!";

  // 1a. Register
  const reg = await api("POST", "/api/auth/register", { name: "E2E Tester", email: EMAIL, password: PASS });
  assert("AUTH-01: Register with name/email/password → 201",   reg.status === 201);
  assert("AUTH-01: User id returned",                          reg.body?.user?.id != null);
  assert("AUTH-02: passwordHash not in response",              reg.body?.user?.passwordHash == null);
  const setCookie = reg.headers.get("set-cookie") ?? "";
  const tokenMatch = setCookie.match(/hg_token=([^;]+)/);
  const COOKIE = tokenMatch ? `hg_token=${tokenMatch[1]}` : "";
  assert("AUTH-04: httpOnly cookie set on register",           setCookie.toLowerCase().includes("httponly"));
  assert("Cookie present",                                     COOKIE.length > 0);

  // 1b. Duplicate email → 409
  const dup = await fetch(`${BASE}/api/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Dupe User", email: EMAIL, password: PASS }),
  });
  const dupJson = await dup.json().catch(() => null);
  assert("AUTH-08: Duplicate email → 409",                     dup.status === 409);

  // 1c. Login
  const login = await api("POST", "/api/auth/login", { email: EMAIL, password: PASS });
  assert("AUTH-03: Login with email+password → 200",           login.status === 200);
  assert("AUTH-04: httpOnly cookie set on login",              login.headers.get("set-cookie")?.toLowerCase().includes("httponly"));

  // 1d. Wrong password → 401
  const badLogin = await api("POST", "/api/auth/login", { email: EMAIL, password: "wrong" });
  assert("AUTH-03: Wrong password → 401",                      badLogin.status === 401);

  // 1e. Protected routes without auth → redirect
  for (const path of ["/dashboard", "/habits", "/garden", "/progress", "/achievements"]) {
    const r = await fetch(`${BASE}${path}`, { redirect: "manual" });
    assert(`AUTH-06: ${path} without auth → redirect`,         r.status === 307 || r.status === 302);
  }

  // 1f. /me returns user
  const me = await api("GET", "/api/auth/me", null, COOKIE);
  assert("AUTH-05/me: /me returns authed user",                me.status === 200 && me.body?.user?.email === EMAIL);

  // 1g. Logout
  const logout = await api("POST", "/api/auth/logout", null, COOKIE);
  assert("AUTH-05: Logout → 200 + clears cookie",              logout.status === 200 && logout.headers.get("set-cookie")?.includes("Max-Age=0"));

  // Log back in for the rest of the tests
  const relogin = await api("POST", "/api/auth/login", { email: EMAIL, password: PASS });
  const newSC   = relogin.headers.get("set-cookie") ?? "";
  const newTok  = newSC.match(/hg_token=([^;]+)/);
  const CK      = newTok ? `hg_token=${newTok[1]}` : COOKIE;
  const UID     = relogin.body?.user?.id;
  assert("Re-login after logout works",                        relogin.status === 200);

  // ── 2. HABIT MANAGEMENT ───────────────────────────────────────────────────
  console.log("\n【2】 Habit Management");

  // 2a. Create habits across categories
  const h1 = await api("POST", "/api/habits", { name: "Morning Run",   category: "Fitness",     frequency: "Daily",  dailyGoal: 1 }, CK);
  const h2 = await api("POST", "/api/habits", { name: "Read 20 Pages", category: "Learning",    frequency: "Daily",  dailyGoal: 1, description: "Non-fiction only" }, CK);
  const h3 = await api("POST", "/api/habits", { name: "Meditate",      category: "Mindfulness", frequency: "Weekly", dailyGoal: 1 }, CK);
  assert("HAB-01: Create habit with all fields → 201",         h1.status === 201);
  assert("HAB-01: Second habit → 201",                         h2.status === 201);
  assert("HAB-01: Weekly frequency stored",                    h3.body?.habit?.frequency === "Weekly");
  assert("HAB-01: Description stored",                         h2.body?.habit?.description === "Non-fiction only");
  const H1 = h1.body?.habit?.id, H2 = h2.body?.habit?.id, H3 = h3.body?.habit?.id;

  // 2b. List habits
  const list = await api("GET", "/api/habits", null, CK);
  assert("HAB-04: List shows all habits",                      list.body?.habits?.length === 3);
  assert("HAB-04: Completion status present",                  list.body?.habits?.[0]?.completedToday === false);
  assert("HAB-04: Streak present",                             typeof list.body?.habits?.[0]?.currentStreak === "number");

  // 2c. Edit habit
  const edit = await api("PATCH", `/api/habits/${H1}`, { name: "Evening Run", category: "Health" }, CK);
  assert("HAB-02: Edit habit name",                            edit.body?.habit?.name === "Evening Run");
  assert("HAB-02: Edit habit category",                        edit.body?.habit?.category === "Health");

  // 2d. Mark complete (and idempotent)
  const comp1 = await api("POST", `/api/habits/${H1}/complete`, null, CK);
  assert("HAB-06: Mark complete → 200",                        comp1.status === 200);
  assert("HAB-06: XP awarded",                                 comp1.body?.xpGained === 10);
  const comp1b = await api("POST", `/api/habits/${H1}/complete`, null, CK);
  assert("HAB-06: Second mark idempotent → xpGained=0",        comp1b.body?.xpGained === 0);

  // 2e. Undo
  const undo = await api("DELETE", `/api/habits/${H1}/complete`, null, CK);
  assert("HAB-07: Undo completion → XP deducted",              undo.body?.xpGained < 0 || undo.body?.totalXP < comp1.body?.totalXP);

  // 2f. List shows pending/completed filter
  await api("POST", `/api/habits/${H1}/complete`, null, CK); // re-complete
  const list2 = await api("GET", "/api/habits", null, CK);
  const completedCount = list2.body?.habits?.filter((h) => h.completedToday).length;
  assert("HAB-06: Completion reflected in list",               completedCount === 1);

  // 2g. Cross-user isolation
  const reg2 = await api("POST", "/api/auth/register", { name: "Other", email: `other_${ts}@example.com`, password: "Pass1234!" });
  const sc2  = reg2.headers.get("set-cookie") ?? "";
  const ck2  = sc2.match(/hg_token=([^;]+)/)?.[1] ? `hg_token=${sc2.match(/hg_token=([^;]+)/)[1]}` : "";
  const cross = await api("GET", `/api/habits/${H1}`, null, ck2);
  assert("HAB-04: Cross-user habit access → 403",              cross.status === 403);

  // 2h. Delete habit
  const del = await api("DELETE", `/api/habits/${H3}`, null, CK);
  assert("HAB-03: Delete habit → 200",                        del.status === 200);
  const list3 = await api("GET", "/api/habits", null, CK);
  assert("HAB-03: Habit removed from list",                    list3.body?.habits?.length === 2);

  // ── 3. HABIT TRACKING ─────────────────────────────────────────────────────
  console.log("\n【3】 Habit Tracking");

  // Backfill 4 days on H1 for streak testing
  for (const d of [4, 3, 2, 1]) {
    await prisma.habitCompletion.create({
      data: { habitId: H1, userId: UID, completedOn: utcMidnight(d), xpAwarded: 10 },
    });
  }

  // Recalculate streak via completing today (already done above, so it's idempotent)
  // The streak helper should see days 4,3,2,1,0 → streak = 5
  // Force recalc by getting habit stats
  const hs = await api("GET", `/api/stats/habits/${H1}`, null, CK);
  // Note: streak in DB may need a re-complete to update — check via /habits list
  const listStreaks = await api("GET", "/api/habits", null, CK);
  const h1Streak = listStreaks.body?.habits?.find((h) => h.id === H1)?.currentStreak;

  // TRK-01: Dashboard stats
  const daily = await api("GET", "/api/stats/daily", null, CK);
  assert("TRK-01: Daily stats → 200",                          daily.status === 200);
  assert("TRK-01: totalHabits = 2",                            daily.body?.stats?.totalHabits === 2);
  assert("TRK-01: completedToday ≥ 1",                        daily.body?.stats?.completedToday >= 1);
  assert("TRK-01: currentStreak in stats",                     typeof daily.body?.stats?.currentStreak === "number");
  assert("TRK-01: completionPct present",                      typeof daily.body?.stats?.completionPct === "number");

  // TRK-02/03: Weekly + monthly stats
  const weekly  = await api("GET", "/api/stats/weekly",  null, CK);
  const monthly = await api("GET", "/api/stats/monthly", null, CK);
  assert("TRK-02: Weekly stats → 7 days",                      weekly.body?.weekly?.days?.length === 7);
  assert("TRK-03: Monthly stats → 30 days",                    monthly.body?.monthly?.days?.length === 30);
  assert("TRK-07: Weekly totalCompletions ≥ 5",                weekly.body?.weekly?.totalCompletions >= 5);

  // TRK-04/05: Streak data
  assert("TRK-05: longestStreak in habit stats",               hs.body?.habitStats?.longestStreak >= 1);
  assert("TRK-06: totalCompletions in habit stats",            hs.body?.habitStats?.totalCompletions >= 1);
  assert("TRK-06: firstCompletedDate present",                 hs.body?.habitStats?.firstCompletedDate != null);

  // ── 4. VIRTUAL GARDEN ─────────────────────────────────────────────────────
  console.log("\n【4】 Virtual Garden");

  // Complete H2 to trigger 100% daily bonus → more XP
  await api("POST", `/api/habits/${H2}/complete`, null, CK);
  await api("POST", "/api/garden/sync", null, CK);

  const garden = await api("GET", "/api/garden", null, CK);
  assert("GAR-01/02: Garden returns 20 plants",                garden.body?.garden?.plants?.length === 20);
  assert("GAR-10: totalXP > 0 persisted",                     garden.body?.garden?.totalXP > 0);
  assert("GAR-04: At least 1 plant unlocked (Daisy at 0 XP)", garden.body?.garden?.unlockedCount >= 1);

  // Check Daisy is unlocked (threshold = 0)
  const daisy = garden.body?.garden?.plants?.find((p) => p.slug === "daisy");
  assert("GAR-04: Daisy unlocked at any XP ≥ 0",              daisy?.locked === false);
  assert("GAR-05: Daisy has a growth stage",                   daisy?.stage != null);
  assert("GAR-06: Plant has progressPct",                      typeof daisy?.progressPct === "number");
  assert("GAR-06: Plant has nextStageAt",                      daisy?.nextStageAt !== undefined);
  assert("GAR-07: Locked plant has xpThreshold",               garden.body?.garden?.plants?.find((p) => p.locked)?.xpThreshold > 0);

  // GAR-05: Set XP to 60 and sync — Daisy should be Sprout
  await prisma.user.update({ where: { id: UID }, data: { totalXP: 60 } });
  const sync = await api("POST", "/api/garden/sync", null, CK);
  assert("GAR-05: Sync returns newlyUnlocked",                 typeof sync.body?.newlyUnlocked === "number");
  const garden2 = await api("GET", "/api/garden", null, CK);
  const daisy2  = garden2.body?.garden?.plants?.find((p) => p.slug === "daisy");
  assert("GAR-05: Daisy at Sprout stage (60 XP, delta=60≥50)", daisy2?.stage === "Sprout");

  // ── 5. GAMIFICATION ───────────────────────────────────────────────────────
  console.log("\n【5】 Gamification");

  // Reset to clean XP for precise checks
  await prisma.user.update({ where: { id: UID }, data: { totalXP: 0 } });
  await prisma.habitCompletion.deleteMany({ where: { userId: UID } });
  await prisma.userPlant.deleteMany({ where: { userId: UID } });
  await prisma.userAchievement.deleteMany({ where: { userId: UID } });
  await prisma.userStreak.updateMany({ where: { userId: UID }, data: { currentStreak: 0, longestStreak: 0 } });
  await prisma.dailyGoal.deleteMany({ where: { userId: UID } }); // clear bonusAwarded flags

  // Complete H1 — first ever completion
  const c_first = await api("POST", `/api/habits/${H1}/complete`, null, CK);
  assert("GAM-01: Completing habit → +10 XP",                  c_first.body?.xpGained === 10);
  assert("GAM-04: Level 1 at 10 XP",                           c_first.body?.level === 1);

  // Complete H2 — triggers 100% daily bonus (2/2 habits)
  const c_second = await api("POST", `/api/habits/${H2}/complete`, null, CK);
  assert("GAM-02: 100% completion → dailyBonus = true",        c_second.body?.dailyBonus === true);
  assert("GAM-02: Daily bonus = +20 XP",                       c_second.body?.totalXP === 40); // 10+10+20

  // GAM-05: Duplicate completion → 0 XP
  const c_dup = await api("POST", `/api/habits/${H1}/complete`, null, CK);
  assert("GAM-05: Duplicate completion → xpGained = 0",        c_dup.body?.xpGained === 0);
  assert("GAM-05: totalXP unchanged",                          c_dup.body?.totalXP === 40);

  // GAM-04: Level formula check
  await prisma.user.update({ where: { id: UID }, data: { totalXP: 100 } });
  const meLevel = await api("GET", "/api/auth/me", null, CK);
  assert("GAM-04: Level = floor(100/100)+1 = 2",               meLevel.body?.user?.level === 2);

  // GAM-07: Achievements granted exactly once
  await prisma.user.update({ where: { id: UID }, data: { totalXP: 0 } });
  await prisma.habitCompletion.deleteMany({ where: { userId: UID } });
  await prisma.userAchievement.deleteMany({ where: { userId: UID } });

  const ca = await api("POST", `/api/habits/${H1}/complete`, null, CK);
  assert("GAM-07: first-seed achievement granted on first completion", ca.body?.newAchievements?.some((a) => a === "First Seed"));
  const ca2 = await api("DELETE", `/api/habits/${H1}/complete`, null, CK);
  const ca3 = await api("POST", `/api/habits/${H1}/complete`, null, CK);
  assert("GAM-07: Achievement not duplicated on re-complete",   !ca3.body?.newAchievements?.includes("First Seed"));

  // GAM-03: 7-day streak bonus
  await prisma.habitCompletion.deleteMany({ where: { userId: UID } });
  await prisma.userStreak.updateMany({ where: { userId: UID }, data: { currentStreak: 0, longestStreak: 0 } });
  for (const d of [6, 5, 4, 3, 2, 1]) {
    await prisma.habitCompletion.create({
      data: { habitId: H1, userId: UID, completedOn: utcMidnight(d), xpAwarded: 10 },
    });
  }
  await prisma.user.update({ where: { id: UID }, data: { totalXP: 0 } });
  const streakComp = await api("POST", `/api/habits/${H1}/complete`, null, CK);
  assert("GAM-03: 7-day streak fires bonus",                   streakComp.body?.streakBonus === true);
  assert("GAM-03: streak currentStreak = 7",                   streakComp.body?.currentStreak === 7);

  // ── 6. DASHBOARD ─────────────────────────────────────────────────────────
  console.log("\n【6】 Dashboard");

  const dashPage = await getPage("/dashboard", CK);
  assert("DASH-01: Dashboard returns 200",                     dashPage.status === 200);
  assert("DASH-01: Welcome greeting present",                  dashPage.html.includes("E2E Tester") || dashPage.html.includes("E2E"));
  assert("DASH-02: Total Habits stat card",                    dashPage.html.includes("Total Habits"));
  assert("DASH-02: Done Today stat card",                      dashPage.html.includes("Done Today"));
  assert("DASH-02: Streak stat card",                          dashPage.html.includes("Streak"));
  assert("DASH-02: Total XP stat card",                        dashPage.html.includes("Total XP"));
  assert("DASH-03: Today's habits checklist",                  dashPage.html.includes("Today"));
  assert("DASH-04: Garden preview section",                    dashPage.html.includes("My Garden"));
  assert("DASH-05: Recent badges section",                     dashPage.html.includes("Recent Badges"));
  assert("DASH-06: Weekly chart section",                      dashPage.html.includes("This Week"));

  // ── 7. PAGES ──────────────────────────────────────────────────────────────
  console.log("\n【7】 All Pages");

  const pageChecks = [
    { path: "/",             label: "Landing",       check: (h) => h.includes("Build Habits") },
    { path: "/login",        label: "Login",         check: (h) => h.includes("Welcome back") },
    { path: "/register",     label: "Register",      check: (h) => h.includes("Start your garden") },
    { path: "/dashboard",    label: "Dashboard",     check: (h) => h.includes("Total Habits"), auth: true },
    { path: "/habits",       label: "My Habits",     check: (h) => h.includes("My Habits"), auth: true },
    { path: "/habits/new",   label: "Add Habit",     check: (h) => h.includes("Plant a New Habit"), auth: true },
    { path: "/garden",       label: "Garden",        check: (h) => h.includes("Virtual Garden"), auth: true },
    { path: "/progress",     label: "Progress",      check: (h) => h.includes("Progress"), auth: true },
    { path: "/achievements", label: "Achievements",  check: (h) => h.includes("Achievement"), auth: true },
    { path: "/profile",      label: "Profile",       check: (h) => h.includes("My Profile"), auth: true },
    { path: "/settings",     label: "Settings",      check: (h) => h.includes("Settings"), auth: true },
  ];

  for (const { path, label, check, auth } of pageChecks) {
    const r = await getPage(path, auth ? CK : undefined);
    assert(`Page ${label} (${path}) returns 200`,             r.status === 200);
    assert(`Page ${label} has expected content`,              check(r.html));
  }

  // ── 8. DATA PERSISTENCE ───────────────────────────────────────────────────
  console.log("\n【8】 Data Persistence");

  // Logout and log back in — verify data persists
  await api("POST", "/api/auth/logout", null, CK);
  const relogin2 = await api("POST", "/api/auth/login", { email: EMAIL, password: PASS });
  const sc3 = relogin2.headers.get("set-cookie") ?? "";
  const ck3 = sc3.match(/hg_token=([^;]+)/)?.[1] ? `hg_token=${sc3.match(/hg_token=([^;]+)/)[1]}` : CK;
  assert("Data persists after logout/login",                   relogin2.status === 200);

  const listAfter = await api("GET", "/api/habits", null, ck3);
  assert("Habits persist after re-login",                      listAfter.body?.habits?.length === 2);

  const achAfter = await api("GET", "/api/achievements", null, ck3);
  assert("Achievements persist after re-login",                achAfter.body?.earnedCount >= 1);

  const gardenAfter = await api("GET", "/api/garden", null, ck3);
  assert("Garden state persists after re-login",               gardenAfter.body?.garden?.unlockedCount >= 0);

  const meAfter = await api("GET", "/api/auth/me", null, ck3);
  assert("User profile persists after re-login",               meAfter.body?.user?.email === EMAIL);

  // ── 9. EDIT + DELETE FLOW ─────────────────────────────────────────────────
  console.log("\n【9】 Edit and Delete Flow");

  const editPage = await getPage(`/habits/${H1}/edit`, ck3);
  assert("Edit page returns 200",                              editPage.status === 200);
  assert("Edit page pre-fills habit name",                     editPage.html.includes("Evening Run"));

  const editApi = await api("PATCH", `/api/habits/${H2}`, { name: "Read Fiction", dailyGoal: 2 }, ck3);
  assert("Edit saves new name",                                editApi.body?.habit?.name === "Read Fiction");
  assert("Edit saves new daily goal",                          editApi.body?.habit?.dailyGoal === 2);

  const listVerify = await api("GET", "/api/habits", null, ck3);
  assert("Edit reflected in list",                             listVerify.body?.habits?.some((h) => h.name === "Read Fiction"));

  const delH2 = await api("DELETE", `/api/habits/${H2}`, null, ck3);
  assert("Delete habit → 200",                                 delH2.status === 200);

  const listAfterDel = await api("GET", "/api/habits", null, ck3);
  assert("Deleted habit disappears from list",                 !listAfterDel.body?.habits?.some((h) => h.id === H2));
  assert("Remaining habits correct (1 left)",                  listAfterDel.body?.habits?.length === 1);

  // ── 10. SECURITY ──────────────────────────────────────────────────────────
  console.log("\n【10】 Security");

  assert("All API mutations require auth (sample check)",      (await api("POST", "/api/habits", { name: "X" })).status === 401);
  assert("Cross-user habit access denied",                     (await api("GET", `/api/habits/${H1}`, null, ck2)).status === 403);
  assert("Cross-user habit completion denied",                 (await api("POST", `/api/habits/${H1}/complete`, null, ck2)).status === 403);
  assert("Invalid JWT → 401",                                  (await api("GET", "/api/auth/me", null, "hg_token=bad.token.here")).status === 401);
  assert("Profile update requires auth",                       (await api("PATCH", "/api/profile", { name: "X" })).status === 401);

  // ── 11. VALIDATION ────────────────────────────────────────────────────────
  console.log("\n【11】 Input Validation");

  assert("Empty habit name → 400",                             (await api("POST", "/api/habits", { name: "" }, ck3)).status === 400);
  assert("Invalid category → 400",                             (await api("POST", "/api/habits", { name: "X", category: "InvalidCat" }, ck3)).status === 400);
  assert("Invalid email register → 400",                       (await api("POST", "/api/auth/register", { name: "X", email: "bad", password: "12345678" })).status === 400);
  assert("Short password register → 400",                      (await api("POST", "/api/auth/register", { name: "X", email: "x@x.com", password: "short" })).status === 400);
  assert("Invalid hex avatarColour → 400",                     (await api("PATCH", "/api/profile", { avatarColour: "not-hex" }, ck3)).status === 400);

  // ── FINAL SUMMARY ─────────────────────────────────────────────────────────
  console.log("\n╔══════════════════════════════════════════════════════╗");
  console.log(  "║                   RESULTS SUMMARY                   ║");
  console.log(  "╚══════════════════════════════════════════════════════╝");
  console.log(`\n  Total Passed: ${totalPass}`);
  console.log(`  Total Failed: ${totalFail}`);

  if (totalFail > 0) {
    console.error("\n  Failed checks:");
    RESULTS.filter((r) => !r.ok).forEach((r) => console.error(`    ✗  ${r.label}`));
    console.error("\n❌ E2E verification FAILED");
    process.exit(1);
  } else {
    console.log("\n✅ ALL E2E CHECKS PASSED — Application is verified!");
  }
} finally {
  await prisma.$disconnect();
}
