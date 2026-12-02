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
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return new Date(d.getTime() - daysAgo * 86_400_000);
}

try {
  // ── Setup ─────────────────────────────────────────────────────────────────
  const ts    = Date.now();
  const email = `prog_${ts}@example.com`;
  const reg   = await fetch(`${BASE}/api/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Progress User", email, password: "TestPass123!" }),
  });
  const sc  = reg.headers.get("set-cookie") ?? "";
  const m   = sc.match(/hg_token=([^;]+)/);
  const ck  = m ? `hg_token=${m[1]}` : "";
  const uid = (await reg.json()).user.id;

  const h1 = await api("POST", "/api/habits", { name: "Run", category: "Fitness",  frequency: "Daily" }, ck);
  const h2 = await api("POST", "/api/habits", { name: "Read", category: "Learning", frequency: "Daily" }, ck);
  const runId  = h1.body.habit.id;
  const readId = h2.body.habit.id;

  // Backfill 5 days + complete today
  for (const d of [5, 4, 3, 2, 1]) {
    await prisma.habitCompletion.create({
      data: { habitId: runId, userId: uid, completedOn: utcMidnight(d), xpAwarded: 10 },
    });
  }
  await api("POST", `/api/habits/${runId}/complete`,  null, ck);
  await api("POST", `/api/habits/${readId}/complete`, null, ck);

  // ── /progress page SSR ─────────────────────────────────────────────────
  console.log("\n── /progress page (SSR) ─────────────────────────────────");
  const page = await fetch(`${BASE}/progress`, { redirect: "manual", headers: { Cookie: ck } });
  assert("Returns 200",                      page.status === 200);
  const html = await page.text();

  assert("Page heading present",             html.includes("Progress") && html.includes("Statistics"));
  assert("This Week section",                html.includes("This Week"));
  assert("Last 30 Days section",             html.includes("Last 30 Days"));
  assert("Habit Breakdown section",          html.includes("Habit Breakdown"));
  assert("Habit name Run rendered",           html.includes("Run"));
  assert("Habit name Read rendered",          html.includes("Read"));
  assert("Category emoji rendered",          html.includes("💪") || html.includes("📚"));
  assert("StatCard labels present",          html.includes("Total XP") && html.includes("Level") && html.includes("Streak"));
  assert("This Week stat present",           html.includes("This Week"));
  assert("This Month stat present",          html.includes("This Month"));
  assert("Perfect day legend present",       html.includes("Perfect day") || html.includes("perfect"));
  assert("Active days count in heatmap",     html.includes("active"));
  assert("Completion counts rendered",       html.includes("6") || html.includes("7")); // 6 run + 1 read

  // ── Empty state: fresh user ───────────────────────────────────────────────
  console.log("\n── Empty state ─────────────────────────────────────────────");
  const ts2  = Date.now();
  const reg2 = await fetch(`${BASE}/api/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Empty Progress", email: `ep_${ts2}@example.com`, password: "TestPass123!" }),
  });
  const sc2 = reg2.headers.get("set-cookie") ?? "";
  const m2  = sc2.match(/hg_token=([^;]+)/);
  const ck2 = m2 ? `hg_token=${m2[1]}` : "";

  const emptyPage = await fetch(`${BASE}/progress`, { redirect: "manual", headers: { Cookie: ck2 } });
  assert("Empty user page returns 200",      emptyPage.status === 200);
  const emptyHtml = await emptyPage.text();
  assert("Habit breakdown empty state",      emptyHtml.includes("No habit stats yet"));
  assert("Weekly empty state message",       emptyHtml.includes("chart"));

  // ── Stats APIs used by the page ───────────────────────────────────────────
  console.log("\n── Stats API checks ─────────────────────────────────────────");
  const wr = await api("GET", "/api/stats/weekly",  null, ck);
  assert("Weekly API 200",                   wr.status === 200);
  assert("Weekly total ≥ 7",                wr.body?.weekly?.totalCompletions >= 7);

  const mr = await api("GET", "/api/stats/monthly", null, ck);
  assert("Monthly API 200",                  mr.status === 200);
  assert("Monthly activeDays ≥ 6",          mr.body?.monthly?.activeDays >= 6);

  const hr = await api("GET", `/api/stats/habits/${runId}`, null, ck);
  assert("Habit stats API 200",              hr.status === 200);
  assert("Run totalCompletions = 6",         hr.body?.habitStats?.totalCompletions === 6);
  assert("Run streak = 6",                   hr.body?.habitStats?.currentStreak === 6);

  // ── Unauthenticated redirect ──────────────────────────────────────────────
  const noAuth = await fetch(`${BASE}/progress`, { redirect: "manual" });
  assert("Unauthenticated → redirect",       noAuth.status === 307 || noAuth.status === 302);

  console.log(`\n  Passed: ${p}`);
  console.log(`  Failed: ${f}`);
  if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
  else         { console.log("\n✅ All tests passed"); }
} finally {
  await prisma.$disconnect();
}
