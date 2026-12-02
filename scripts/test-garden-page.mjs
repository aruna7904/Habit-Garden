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

try {
  // ── Setup: register + habits + completions ────────────────────────────────
  const ts    = Date.now();
  const email = `gpage_${ts}@example.com`;
  const reg   = await fetch(`${BASE}/api/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Garden Page", email, password: "TestPass123!" }),
  });
  const sc  = reg.headers.get("set-cookie") ?? "";
  const m   = sc.match(/hg_token=([^;]+)/);
  const ck  = m ? `hg_token=${m[1]}` : "";
  const uid = (await reg.json()).user.id;

  // Set XP directly so Daisy is Sprout and Sunflower is unlocked
  await prisma.user.update({ where: { id: uid }, data: { totalXP: 70 } });
  await api("POST", "/api/garden/sync", null, ck);

  // ── GET /garden page ──────────────────────────────────────────────────────
  console.log("\n── /garden page (SSR) ────────────────────────────────────");
  const page = await fetch(`${BASE}/garden`, { redirect: "manual", headers: { Cookie: ck } });
  assert("Returns 200",                      page.status === 200);
  const html = await page.text();

  assert("Page heading present",             html.includes("My Virtual Garden"));
  assert("Total XP shown",                   html.includes("70"));
  assert("Level shown",                      /Lv(<!-- -->|\s)*1/.test(html));
  assert("Garden tier banner rendered",      html.includes("Garden") || html.includes("garden"));
  assert("Motivational message present",     html.includes("sprout") || html.includes("seed") || html.includes("grow") || html.includes("water"));
  assert("Plant Collection heading",         html.includes("Plant Collection"));
  assert("Shows unlocked count",             html.includes("2 of 20 unlocked") || html.includes("of 20 unlocked"));
  assert("Daisy name rendered",              html.includes("Daisy"));
  assert("Sunflower name rendered",          html.includes("Sunflower"));
  assert("Sprout stage label shown",         html.includes("Sprout"));
  assert("Seed stage label shown",           html.includes("Seed"));
  assert("XP to unlock shown for locked",    html.includes("XP to unlock") || html.includes("to unlock"));
  assert("Filter bar rendered",              html.includes("Unlocked") && html.includes("Locked") && html.includes("Mature"));
  assert("Next species hint",                html.includes("Next new species"));
  assert("Sidebar renders",                  html.includes("Habit Garden"));

  // ── Unauthenticated redirect ───────────────────────────────────────────────
  const noAuth = await fetch(`${BASE}/garden`, { redirect: "manual" });
  assert("Unauthenticated → redirect",       noAuth.status === 307 || noAuth.status === 302);

  // ── CSS contains garden colours ────────────────────────────────────────────
  console.log("\n── CSS compilation check ─────────────────────────────────");
  const cssLinks = html.match(/href="([^"]*layout\.css[^"]*)"/g) ?? [];
  if (cssLinks.length > 0) {
    const cssUrl = cssLinks[0].replace('href="', "").replace('"', "");
    const cssRes = await fetch(`http://localhost:3000${cssUrl}`, { redirect: "follow" });
    const css    = await cssRes.text();
    assert("garden-500 colour in CSS",         css.includes("garden") || css.includes("#22c55e") || css.includes("22c55e"));
    assert("animate-sway in CSS",              css.includes("sway") || css.includes("animate-sway"));
  } else {
    assert("CSS link found in HTML",           false);
  }

  console.log(`\n  Passed: ${p}`);
  console.log(`  Failed: ${f}`);
  if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
  else         { console.log("\n✅ All tests passed"); }
} finally {
  await prisma.$disconnect();
}
