const BASE = "http://localhost:3000";
let p = 0, f = 0;

function assert(label, cond) {
  if (cond) { console.log("  ✓ ", label); p++; }
  else       { console.error("  ✗  FAIL:", label); f++; }
}

// 1. /register
const r1   = await fetch(BASE + "/register", { redirect: "manual" });
const html1 = await r1.text();
assert("/register returns 200",               r1.status === 200);
assert("/register has 'Start your garden'",   html1.includes("Start your garden"));
assert("/register has name field",            html1.includes("Full Name"));
assert("/register has email field",           html1.includes("Email Address"));
assert("/register has password field",        html1.includes("Password"));
assert("/register links to /login",           html1.includes("/login"));

// 2. /login
const r2   = await fetch(BASE + "/login", { redirect: "manual" });
const html2 = await r2.text();
assert("/login returns 200",                  r2.status === 200);
assert("/login has 'Welcome back'",           html2.includes("Welcome back"));
assert("/login has email field",              html2.includes("Email Address"));
assert("/login links to /register",           html2.includes("/register"));

// 3. /dashboard without cookie → redirect to /login
const r3 = await fetch(BASE + "/dashboard", { redirect: "manual" });
assert("/dashboard without auth is redirect", r3.status === 307 || r3.status === 302 || r3.status === 308);
const loc = r3.headers.get("location") ?? "";
assert("redirect target contains /login",     loc.includes("/login"));

// 4. Register a fresh user then access /dashboard with cookie
const ts    = Date.now();
const email = `pagetest_${ts}@example.com`;
const reg   = await fetch(BASE + "/api/auth/register", {
  method:  "POST",
  headers: { "Content-Type": "application/json" },
  body:    JSON.stringify({ name: "Page Tester", email, password: "TestPass123!" }),
});
const regData  = await reg.json();
const setCookie = reg.headers.get("set-cookie") ?? "";
const tokenMatch = setCookie.match(/hg_token=([^;]+)/);
const cookie = tokenMatch ? `hg_token=${tokenMatch[1]}` : "";

assert("Register succeeds for page test user",     reg.status === 201);
assert("Cookie returned after register",           cookie.length > 0);

// 5. /dashboard WITH valid cookie → 200
const r5 = await fetch(BASE + "/dashboard", {
  redirect: "manual",
  headers: { Cookie: cookie },
});
assert("/dashboard with valid cookie returns 200", r5.status === 200);
const html5 = await r5.text();
assert("/dashboard shows user name",               html5.includes("Page Tester"));

// 6. Authenticated user hitting /login → redirect to /dashboard
const r6 = await fetch(BASE + "/login", {
  redirect: "manual",
  headers: { Cookie: cookie },
});
assert("/login with valid cookie redirects away",  r6.status === 307 || r6.status === 302 || r6.status === 308);
const loc6 = r6.headers.get("location") ?? "";
assert("redirect target is /dashboard",            loc6.includes("/dashboard"));

console.log(`\n  Passed: ${p}`);
console.log(`  Failed: ${f}`);
if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
else         { console.log("\n✅ All tests passed"); }
