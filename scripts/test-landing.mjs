const BASE = "http://localhost:3000";
let p = 0, f = 0;

function assert(label, cond) {
  if (cond) { console.log(`  ✓  ${label}`); p++; }
  else       { console.error(`  ✗  FAIL: ${label}`); f++; }
}

console.log("\n── Landing page (/) ─────────────────────────────────────");
const page = await fetch(`${BASE}/`, { redirect: "manual" });
assert("Returns 200",                      page.status === 200);
const html = await page.text();

// Nav
assert("Brand name in nav",                html.includes("Habit Garden"));
assert("Log In nav link",                  html.includes("Log In"));
assert("Get Started nav link",             html.includes("Get Started Free"));

// Hero
assert("Hero heading H1 present",          html.includes("Build Habits"));
assert("Hero subheading present",          html.includes("Grow Your Garden"));
assert("Hero description present",         html.includes("virtual garden"));
assert("Primary CTA present",              html.includes("Plant Your First Seed"));
assert("Register CTA links to /register",  html.includes("/register"));
assert("Login CTA links to /login",        html.includes("/login"));

// Garden preview strip
assert("Garden preview section",           html.includes("grows with every habit"));
assert("Plant emojis rendered",            html.includes("🌱") && html.includes("🌳") && html.includes("🌸"));

// Features
assert("Features section present",        html.includes("Everything you need"));
assert("Feature: Habit Tracking",          html.includes("Daily Habit Tracking"));
assert("Feature: Virtual Garden",          html.includes("Virtual Garden"));
assert("Feature: Streak System",           html.includes("Streak System"));
assert("Feature: Analytics",               html.includes("Progress Analytics"));
assert("Feature: Achievements",            html.includes("Achievements"));
assert("Feature: XP & Levels",             html.includes("XP") && html.includes("Levels"));

// How it works
assert("How it works section",             html.includes("How it works"));
assert("Step 1: Create",                   html.includes("Create your habits"));
assert("Step 2: Complete",                 html.includes("Complete them daily"));
assert("Step 3: Watch bloom",              html.includes("Watch your garden bloom"));

// Gamification callout
assert("Gamification section present",     html.includes("gamified"));
assert("20 unique plants callout",         html.includes("20"));
assert("10 achievements callout",          html.includes("10"));
assert("XP per habit shown",               html.includes("10 XP") || html.includes("10"));
assert("Start Earning XP CTA",            html.includes("Start Earning XP"));

// Achievements showcase
assert("Achievements section present",     html.includes("Earn achievements"));
assert("First Seed achievement shown",     html.includes("First Seed"));
assert("Consistency Champion shown",       html.includes("Consistency Champion"));
assert("Full Bloom shown",                 html.includes("Full Bloom"));

// Final CTA
assert("Final CTA present",               html.includes("Ready to grow"));
assert("Free CTA button",                  html.includes("Get Started") && html.includes("Free"));
assert("No credit card note",              html.includes("No credit card"));

// Footer
assert("Footer present",                   html.includes("Built with Next.js"));

// No auth required (not a redirect)
assert("Does not redirect unauthenticated", page.status === 200);

// Authenticated user hitting / → still 200 (not redirected)
// (Middleware only redirects /login and /register, not /)
const ts    = Date.now();
const reg   = await fetch(`${BASE}/api/auth/register`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Landing Test", email: `land_${ts}@example.com`, password: "TestPass123!" }),
});
const sc  = reg.headers.get("set-cookie") ?? "";
const m   = sc.match(/hg_token=([^;]+)/);
const ck  = m ? `hg_token=${m[1]}` : "";
const authPage = await fetch(`${BASE}/`, { redirect: "manual", headers: { Cookie: ck } });
assert("Authenticated user can still visit /", authPage.status === 200);

// /login with auth → redirected to /dashboard
const loginRedir = await fetch(`${BASE}/login`, { redirect: "manual", headers: { Cookie: ck } });
assert("Authed user on /login → redirect",  loginRedir.status === 307 || loginRedir.status === 302);

// /register with auth → redirected to /dashboard
const regRedir = await fetch(`${BASE}/register`, { redirect: "manual", headers: { Cookie: ck } });
assert("Authed user on /register → redirect", regRedir.status === 307 || regRedir.status === 302);

console.log(`\n  Passed: ${p}`);
console.log(`  Failed: ${f}`);
if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
else         { console.log("\n✅ All tests passed"); }
