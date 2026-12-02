const BASE = "http://localhost:3000";
let p = 0, f = 0;

function assert(label, cond) {
  if (cond) { console.log(`  ✓  ${label}`); p++; }
  else       { console.error(`  ✗  FAIL: ${label}`); f++; }
}

// ── Setup ─────────────────────────────────────────────────────────────────────
const ts    = Date.now();
const email = `polish_${ts}@example.com`;
const reg   = await fetch(`${BASE}/api/auth/register`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Polish User", email, password: "TestPass123!" }),
});
const sc  = reg.headers.get("set-cookie") ?? "";
const m   = sc.match(/hg_token=([^;]+)/);
const ck  = m ? `hg_token=${m[1]}` : "";
assert("User registered", reg.status === 201);

// ── 404 page ──────────────────────────────────────────────────────────────────
console.log("\n── 404 not-found page ────────────────────────────────────");
const notFound = await fetch(`${BASE}/this-does-not-exist-at-all`, { redirect: "manual" });
assert("Returns 404",                       notFound.status === 404);
const html404 = await notFound.text();
assert("404 message present",               html404.includes("404"));
assert("Not found text present",           html404.includes("not found") || html404.includes("Page not found"));
assert("Back to Dashboard link",            html404.includes("Dashboard"));
assert("Go Home link",                      html404.includes("Go Home"));

// ── Dashboard layout has mobile nav ───────────────────────────────────────────
console.log("\n── Mobile navigation ──────────────────────────────────────");
const dash = await fetch(`${BASE}/dashboard`, { redirect: "manual", headers: { Cookie: ck } });
assert("Dashboard returns 200",             dash.status === 200);
const dashHtml = await dash.text();
assert("Mobile nav links present",          dashHtml.includes("Garden") && dashHtml.includes("Progress") && dashHtml.includes("Awards"));
assert("Main content has pb-24 for mobile", dashHtml.includes("pb-24"));

// ── Loading state references ──────────────────────────────────────────────────
console.log("\n── Loading and error boundary files ─────────────────────");
const { existsSync } = await import("fs");
assert("app/loading.tsx exists",            existsSync("app/loading.tsx") || existsSync("c:\\Users\\Lenovo\\Desktop\\habit-garden\\app\\loading.tsx"));
assert("app/error.tsx exists",             existsSync("c:\\Users\\Lenovo\\Desktop\\habit-garden\\app\\error.tsx"));
assert("app/not-found.tsx exists",         existsSync("c:\\Users\\Lenovo\\Desktop\\habit-garden\\app\\not-found.tsx"));
assert("dashboard loading.tsx exists",     existsSync("c:\\Users\\Lenovo\\Desktop\\habit-garden\\app\\(dashboard)\\loading.tsx"));
assert("dashboard error.tsx exists",       existsSync("c:\\Users\\Lenovo\\Desktop\\habit-garden\\app\\(dashboard)\\error.tsx"));

// ── Toast container in root layout ────────────────────────────────────────────
console.log("\n── Toast container ───────────────────────────────────────");
const landing = await fetch(`${BASE}/`, { redirect: "manual" });
const landingHtml = await landing.text();
// ToastContainer is a client component so we check the layout includes it
const layoutContent = await import("fs").then(fs =>
  fs.readFileSync("c:\\Users\\Lenovo\\Desktop\\habit-garden\\app\\layout.tsx", "utf-8")
);
assert("ToastContainer imported in layout", layoutContent.includes("ToastContainer"));
assert("ToastContainer rendered in layout", layoutContent.includes("<ToastContainer"));

// ── UI primitives exist ───────────────────────────────────────────────────────
console.log("\n── UI primitives ─────────────────────────────────────────");
const { existsSync: ex } = await import("fs");
assert("Badge.tsx exists",                 ex("c:\\Users\\Lenovo\\Desktop\\habit-garden\\components\\ui\\Badge.tsx"));
assert("ProgressBar.tsx exists",           ex("c:\\Users\\Lenovo\\Desktop\\habit-garden\\components\\ui\\ProgressBar.tsx"));
assert("Modal.tsx exists",                 ex("c:\\Users\\Lenovo\\Desktop\\habit-garden\\components\\ui\\Modal.tsx"));
assert("Toast.tsx exists",                 ex("c:\\Users\\Lenovo\\Desktop\\habit-garden\\components\\ui\\Toast.tsx"));
assert("AvatarPicker.tsx exists",          ex("c:\\Users\\Lenovo\\Desktop\\habit-garden\\components\\ui\\AvatarPicker.tsx"));
assert("MobileNav.tsx exists",             ex("c:\\Users\\Lenovo\\Desktop\\habit-garden\\components\\layout\\MobileNav.tsx"));

// ── Build artifacts exist ─────────────────────────────────────────────────────
console.log("\n── Production build artifacts ────────────────────────────");
assert("build-manifest.json exists",       ex("c:\\Users\\Lenovo\\Desktop\\habit-garden\\.next\\build-manifest.json"));
assert(".next/server/app exists",          ex("c:\\Users\\Lenovo\\Desktop\\habit-garden\\.next\\server\\app"));

// ── All pages return 200 with auth ────────────────────────────────────────────
console.log("\n── All protected pages return 200 ────────────────────────");
const pages = ["/dashboard", "/habits", "/garden", "/progress", "/achievements", "/profile", "/settings"];
for (const path of pages) {
  const r = await fetch(`${BASE}${path}`, { redirect: "manual", headers: { Cookie: ck } });
  assert(`${path} returns 200`, r.status === 200);
}

// ── All protected pages redirect without auth ─────────────────────────────────
console.log("\n── All protected pages redirect without auth ─────────────");
for (const path of pages) {
  const r = await fetch(`${BASE}${path}`, { redirect: "manual" });
  assert(`${path} redirects without auth`, r.status === 307 || r.status === 302);
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n  Passed: ${p}`);
console.log(`  Failed: ${f}`);
if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
else         { console.log("\n✅ All tests passed"); }
