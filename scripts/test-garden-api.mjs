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
  const headers = { "Content-Type": "application/json" };
  if (cookie) headers["Cookie"] = cookie;
  const res = await fetch(`${BASE}${path}`, {
    method, headers, body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, body: json };
}

try {
  // ── Setup ──────────────────────────────────────────────────────────────────
  const ts    = Date.now();
  const email = `garden_${ts}@example.com`;
  const reg   = await fetch(`${BASE}/api/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Garden User", email, password: "TestPass123!" }),
  });
  const setCookie = reg.headers.get("set-cookie") ?? "";
  const m         = setCookie.match(/hg_token=([^;]+)/);
  const cookie    = m ? `hg_token=${m[1]}` : "";
  const userId    = (await reg.json()).user.id;
  assert("User registered", reg.status === 201);

  // ── GET /api/garden — fresh user (0 XP) ──────────────────────────────────
  console.log("\n── GET /api/garden (0 XP) ───────────────────────────────");
  const g0 = await api("GET", "/api/garden", null, cookie);
  assert("200 response",                       g0.status === 200);
  assert("Has garden object",                  g0.body?.garden != null);
  assert("Has 20 plants",                      g0.body?.garden?.plants?.length === 20);
  assert("Has unlockedCount",                  typeof g0.body?.garden?.unlockedCount === "number");
  assert("Has matureCount",                    typeof g0.body?.garden?.matureCount  === "number");
  assert("Has totalXP",                        typeof g0.body?.garden?.totalXP      === "number");
  assert("Has level",                          typeof g0.body?.garden?.level        === "number");
  assert("totalXP = 0",                        g0.body?.garden?.totalXP === 0);
  assert("level = 1",                          g0.body?.garden?.level   === 1);
  assert("unlockedCount = 1 (Daisy at 0 XP)", g0.body?.garden?.unlockedCount === 1);

  // Daisy (threshold 0) — unlocked from the very start (by design)
  const daisy = g0.body?.garden?.plants?.find((p) => p.slug === "daisy");
  assert("Daisy present in plants array",      daisy != null);
  assert("Daisy is unlocked at 0 XP (threshold=0)", daisy?.locked === false);
  assert("Daisy stage = Seed at 0 XP",          daisy?.stage === "Seed");

  // Plant shape
  const anyPlant = g0.body?.garden?.plants?.[0];
  assert("Plant has id",                       anyPlant?.id != null);
  assert("Plant has slug",                     anyPlant?.slug != null);
  assert("Plant has name",                     anyPlant?.name != null);
  assert("Plant has emoji",                    anyPlant?.emoji != null);
  assert("Plant has xpThreshold",              typeof anyPlant?.xpThreshold === "number");
  assert("Plant has locked bool",              typeof anyPlant?.locked === "boolean");
  assert("Plant has progressPct",              typeof anyPlant?.progressPct === "number");

  // ── Manually set XP to 60 and sync ───────────────────────────────────────
  console.log("\n── After XP = 60 (via DB) ────────────────────────────────");
  await prisma.user.update({ where: { id: userId }, data: { totalXP: 60 } });

  const sync1 = await api("POST", "/api/garden/sync", null, cookie);
  assert("POST /api/garden/sync → 200",         sync1.status === 200);
  assert("Has newlyUnlocked count",             typeof sync1.body?.newlyUnlocked === "number");
  assert("2 plants newly unlocked (60 XP)",     sync1.body?.newlyUnlocked === 2); // daisy (0) + sunflower (50)
  assert("unlockedCount = 2",                   sync1.body?.garden?.unlockedCount === 2);

  // ── GET after sync confirms state ─────────────────────────────────────────
  const g1 = await api("GET", "/api/garden", null, cookie);
  const daisyU = g1.body?.garden?.plants?.find((p) => p.slug === "daisy");
  const sunflower = g1.body?.garden?.plants?.find((p) => p.slug === "sunflower");
  const rose      = g1.body?.garden?.plants?.find((p) => p.slug === "rose"); // 100 XP

  assert("Daisy unlocked at 60 XP",             daisyU?.locked === false);
  assert("Daisy stage = Sprout (60 ≥ 50)",       daisyU?.stage === "Sprout");
  assert("Sunflower unlocked (60 ≥ 50)",         sunflower?.locked === false);
  assert("Sunflower stage = Seed (60 < 100)",    sunflower?.stage === "Seed");
  assert("Rose still locked (60 < 100)",         rose?.locked === true);
  assert("Rose stage = null",                    rose?.stage === null);

  // Progress toward next stage
  assert("Daisy progressPct > 0",               daisyU?.progressPct > 0);
  assert("Sunflower progressPct ≥ 0",            sunflower?.progressPct >= 0);

  // ── Sync idempotency ──────────────────────────────────────────────────────
  console.log("\n── Sync idempotency ───────────────────────────────────────");
  const sync2 = await api("POST", "/api/garden/sync", null, cookie);
  assert("Second sync → 200",                    sync2.status === 200);
  assert("Second sync newlyUnlocked = 0",        sync2.body?.newlyUnlocked === 0);
  assert("unlockedCount still 2",                sync2.body?.garden?.unlockedCount === 2);

  // ── XP = 350 → Daisy goes to Young ───────────────────────────────────────
  console.log("\n── After XP = 350 ─────────────────────────────────────────");
  await prisma.user.update({ where: { id: userId }, data: { totalXP: 350 } });
  const sync3 = await api("POST", "/api/garden/sync", null, cookie);
  assert("Sync at 350 XP → 200",                 sync3.status === 200);

  const g3     = await api("GET", "/api/garden", null, cookie);
  const daisy3 = g3.body?.garden?.plants?.find((p) => p.slug === "daisy");
  // delta = 350 - 0 = 350 ≥ 350 → Mature
  assert("Daisy Mature at 350 XP",               daisy3?.stage === "Mature");
  assert("Daisy progressPct = 100",              daisy3?.progressPct === 100);
  assert("matureCount ≥ 1",                      g3.body?.garden?.matureCount >= 1);

  // Rose (100 XP) now unlocked and advanced
  const rose3 = g3.body?.garden?.plants?.find((p) => p.slug === "rose");
  assert("Rose unlocked at 350 XP",              rose3?.locked === false);
  // delta = 350 - 100 = 250 ≥ 150 → Young
  assert("Rose stage = Young (delta=250)",        rose3?.stage === "Young");

  // ── XP regression (undo scenario) ────────────────────────────────────────
  console.log("\n── XP regression (undo undo) ──────────────────────────────");
  await prisma.user.update({ where: { id: userId }, data: { totalXP: 20 } });
  const sync4 = await api("POST", "/api/garden/sync", null, cookie);
  assert("Sync at 20 XP → 200",                  sync4.status === 200);

  const g4     = await api("GET", "/api/garden", null, cookie);
  const daisy4 = g4.body?.garden?.plants?.find((p) => p.slug === "daisy");
  const daisy4unlocked = g4.body?.garden?.unlockedCount;
  assert("Only Daisy unlocked at 20 XP (next threshold 50)", daisy4unlocked === 1);
  assert("Sunflower re-locked (20 < 50)",         g4.body?.garden?.plants?.find((p) => p.slug === "sunflower")?.locked === true);
  assert("Daisy stage = Seed at 20 XP",           daisy4?.stage === "Seed");

  // UserPlant DB rows must also be cleaned up on regression
  const stalePlants = await prisma.userPlant.findMany({
    where: { userId },
    include: { plant: true },
  });
  assert("UserPlant table has only Daisy after regression",
    stalePlants.length === 1 && stalePlants[0].plant.slug === "daisy");

  // ── Auth protection ────────────────────────────────────────────────────────
  console.log("\n── Auth protection ───────────────────────────────────────");
  const noAuth = await api("GET", "/api/garden");
  assert("GET without cookie → 401",             noAuth.status === 401);
  const noAuthSync = await api("POST", "/api/garden/sync");
  assert("POST sync without cookie → 401",       noAuthSync.status === 401);

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log(`\n  Passed: ${p}`);
  console.log(`  Failed: ${f}`);
  if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
  else         { console.log("\n✅ All tests passed"); }
} finally {
  await prisma.$disconnect();
}
