/**
 * Auth API integration tests — runs against localhost:3000.
 * Uses Node 22 built-in fetch.
 */

const BASE = "http://localhost:3000";
let passed = 0, failed = 0;

function assert(label, condition) {
  if (condition) { console.log(`  ✓  ${label}`); passed++; }
  else           { console.error(`  ✗  FAIL: ${label}`); failed++; }
}

async function req(method, path, body, cookie) {
  const headers = { "Content-Type": "application/json" };
  if (cookie) headers["Cookie"] = cookie;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  const setCookie = res.headers.get("set-cookie") ?? "";
  let json = null;
  try { json = await res.json(); } catch { /* empty body */ }
  return { status: res.status, body: json, setCookie };
}

function extractToken(setCookieHeader) {
  // e.g. "hg_token=xxxxx; HttpOnly; ..."
  const match = setCookieHeader.match(/hg_token=([^;]+)/);
  return match ? `hg_token=${match[1]}` : null;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

const ts   = Date.now();
const EMAIL = `test_${ts}@example.com`;

console.log("\n── POST /api/auth/register ───────────────────────────────");

// 1. Valid registration
const r1 = await req("POST", "/api/auth/register", { name: "Alice Garden", email: EMAIL, password: "SecurePass1!" });
assert("201 on valid registration",       r1.status === 201);
assert("returns user object",             r1.body?.user != null);
assert("user has id",                     r1.body?.user?.id != null);
assert("user email matches",              r1.body?.user?.email === EMAIL);
assert("user name matches",               r1.body?.user?.name === "Alice Garden");
assert("password hash not exposed",       r1.body?.user?.passwordHash == null);
assert("Set-Cookie contains hg_token",    r1.setCookie.includes("hg_token="));
assert("cookie is HttpOnly",              r1.setCookie.toLowerCase().includes("httponly"));
const authCookie = extractToken(r1.setCookie);

// 2. Duplicate email → 409
const r2 = await req("POST", "/api/auth/register", { name: "Bob", email: EMAIL, password: "AnotherPass1!" });
assert("409 on duplicate email",          r2.status === 409);
assert("conflict message present",        r2.body?.error?.includes("already exists"));

// 3. Short password → 400
const r3 = await req("POST", "/api/auth/register", { name: "Valid Name", email: "new@example.com", password: "short" });
assert("400 on short password",           r3.status === 400);

// 4. Invalid email → 400
const r4 = await req("POST", "/api/auth/register", { name: "Valid Name", email: "not-an-email", password: "GoodPassword1!" });
assert("400 on invalid email",            r4.status === 400);

console.log("\n── POST /api/auth/login ──────────────────────────────────");

// 5. Valid login
const r5 = await req("POST", "/api/auth/login", { email: EMAIL, password: "SecurePass1!" });
assert("200 on valid login",              r5.status === 200);
assert("returns user on login",           r5.body?.user != null);
assert("Set-Cookie present on login",     r5.setCookie.includes("hg_token="));
assert("passwordHash not in response",    r5.body?.user?.passwordHash == null);
assert("user email correct",              r5.body?.user?.email === EMAIL);

// 6. Wrong password → 401
const r6 = await req("POST", "/api/auth/login", { email: EMAIL, password: "WrongPassword!" });
assert("401 on wrong password",           r6.status === 401);
assert("vague error (no user enumeration)", r6.body?.error?.includes("Invalid"));

// 7. Unknown email → 401
const r7 = await req("POST", "/api/auth/login", { email: "nobody@nowhere.com", password: "SomePass1!" });
assert("401 on unknown email",            r7.status === 401);

console.log("\n── GET /api/auth/me ──────────────────────────────────────");

// 8. Authenticated /me
const r8 = await req("GET", "/api/auth/me", null, authCookie);
assert("200 on authenticated /me",        r8.status === 200);
assert("/me returns user",                r8.body?.user != null);
assert("/me email matches",               r8.body?.user?.email === EMAIL);
assert("/me has level field",             typeof r8.body?.user?.level === "number");
assert("level is 1 for new user",         r8.body?.user?.level === 1);

// 9. Unauthenticated /me → 401
const r9 = await req("GET", "/api/auth/me");
assert("401 on unauthenticated /me",      r9.status === 401);

// 10. Tampered cookie → 401
const r10 = await req("GET", "/api/auth/me", null, "hg_token=tampered.invalid.jwt");
assert("401 on tampered cookie",          r10.status === 401);

console.log("\n── POST /api/auth/logout ─────────────────────────────────");

// 11. Logout
const r11 = await req("POST", "/api/auth/logout", null, authCookie);
assert("200 on logout",                   r11.status === 200);
assert("clears cookie (Max-Age=0)",       r11.setCookie.includes("Max-Age=0"));

console.log("\n── Summary ───────────────────────────────────────────────");
console.log(`  Passed: ${passed}`);
console.log(`  Failed: ${failed}`);
if (failed > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
else             { console.log("\n✅ All tests passed"); }
