/**
 * Add Habit + Edit Habit page tests.
 * Verifies form rendering, creation via the form's API path,
 * and edit pre-fill + update flow.
 */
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
  try { json = await res.json(); } catch { /* empty */ }
  return { status: res.status, body: json };
}

// ── Setup ─────────────────────────────────────────────────────────────────────
const ts    = Date.now();
const email = `forms_${ts}@example.com`;
const reg   = await fetch(`${BASE}/api/auth/register`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Form Tester", email, password: "TestPass123!" }),
});
const setCookie  = reg.headers.get("set-cookie") ?? "";
const m          = setCookie.match(/hg_token=([^;]+)/);
const cookie     = m ? `hg_token=${m[1]}` : "";
assert("User registered",   reg.status === 201);

// ── /habits/new page ─────────────────────────────────────────────────────────
console.log("\n── /habits/new page ─────────────────────────────────────");
const newPage = await fetch(`${BASE}/habits/new`, { redirect: "manual", headers: { Cookie: cookie } });
assert("Returns 200",                 newPage.status === 200);
const newHtml = await newPage.text();

assert("Create heading present",      newHtml.includes("Plant a New Habit"));
assert("Name field present",           newHtml.includes("Habit Name"));
assert("Description field present",   newHtml.includes("Description"));
assert("Category picker present",     newHtml.includes("Mindfulness"));
assert("All 6 categories render",     ["Health", "Fitness", "Learning", "Mindfulness", "Productivity", "Other"]
  .every((c) => newHtml.includes(c)));
assert("Frequency options render",     newHtml.includes("Daily") && newHtml.includes("Weekly"));
assert("Daily goal stepper present",  newHtml.includes("Daily Goal"));
assert("Submit button text",          newHtml.includes("Plant Habit"));
assert("Cancel button present",       newHtml.includes("Cancel"));
assert("Helper tip present",          newHtml.includes("start small"));

// ── Create a habit (simulating the form's POST) ──────────────────────────────
console.log("\n── Create via API (form submission path) ────────────────");
const create = await api("POST", "/api/habits", {
  name: "Evening Walk",
  description: "30 minutes around the park",
  category: "Health",
  frequency: "Daily",
  dailyGoal: 1,
}, cookie);
assert("201 on create",                create.status === 201);
assert("Name stored",                  create.body?.habit?.name === "Evening Walk");
assert("Category stored",              create.body?.habit?.category === "Health");
const habitId = create.body?.habit?.id;

// ── /habits/[id]/edit page — pre-fill ────────────────────────────────────────
console.log("\n── /habits/[id]/edit page ────────────────────────────────");
const editPage = await fetch(`${BASE}/habits/${habitId}/edit`, {
  redirect: "manual", headers: { Cookie: cookie },
});
assert("Returns 200",                 editPage.status === 200);
const editHtml = await editPage.text();

assert("Edit heading present",         editHtml.includes("Edit Habit"));
assert("Back link present",            editHtml.includes("Back to habits"));
assert("Habit name pre-filled",        editHtml.includes("Evening Walk"));
assert("Description pre-filled",       editHtml.includes("30 minutes around the park"));
assert("Health category selected",     editHtml.includes("Health"));
assert("Save button text",             editHtml.includes("Save Changes"));

// ── Update via API (form's PATCH path) ───────────────────────────────────────
console.log("\n── Update via API (form submission path) ──────────────────");
const update = await api("PATCH", `/api/habits/${habitId}`, {
  name: "Evening Jog",
  description: "Now with more intensity",
  category: "Fitness",
  frequency: "Daily",
  dailyGoal: 2,
}, cookie);
assert("200 on update",                update.status === 200);
assert("Name updated",                  update.body?.habit?.name === "Evening Jog");
assert("Category updated",              update.body?.habit?.category === "Fitness");
assert("Daily goal updated",            update.body?.habit?.dailyGoal === 2);

// ── Edit page reflects the update ────────────────────────────────────────────
const editPage2 = await fetch(`${BASE}/habits/${habitId}/edit`, {
  redirect: "manual", headers: { Cookie: cookie },
});
const editHtml2 = await editPage2.text();
assert("Updated name pre-fills",        editHtml2.includes("Evening Jog"));
assert("Updated description pre-fills", editHtml2.includes("more intensity"));

// ── Cross-user edit guard ────────────────────────────────────────────────────
console.log("\n── Cross-user edit guard ───────────────────────────────────");
const ts2    = Date.now();
const reg2   = await fetch(`${BASE}/api/auth/register`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Other Editor", email: `other_${ts2}@example.com`, password: "TestPass123!" }),
});
const sc2   = reg2.headers.get("set-cookie") ?? "";
const m2    = sc2.match(/hg_token=([^;]+)/);
const ck2   = m2 ? `hg_token=${m2[1]}` : "";

const crossEdit = await fetch(`${BASE}/habits/${habitId}/edit`, {
  redirect: "manual", headers: { Cookie: ck2 },
});
assert("Other user's edit page → 404",  crossEdit.status === 404);

// ── Unknown habit id → 404 ───────────────────────────────────────────────────
const unknownEdit = await fetch(`${BASE}/habits/nonexistent-id/edit`, {
  redirect: "manual", headers: { Cookie: cookie },
});
assert("Unknown habit edit → 404",     unknownEdit.status === 404);

// ── Validation: create with empty name ────────────────────────────────────────
console.log("\n── Validation ──────────────────────────────────────────────");
const badCreate = await api("POST", "/api/habits", {
  name: "", category: "Other",
}, cookie);
assert("400 on empty name",            badCreate.status === 400);
assert("Field error for name",         badCreate.body?.errors?.some((e) => e.field === "name"));

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n  Passed: ${p}`);
console.log(`  Failed: ${f}`);
if (f > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
else         { console.log("\n✅ All tests passed"); }
