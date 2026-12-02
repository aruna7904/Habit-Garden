# Tasks — Habit Garden

> Implementation order: each task must be fully complete (code + verification) before the next begins.  
> Reference: `requirements.md` for FRs/NFRs, `design.md` for schema, API contracts, and component structure.

---

## Phase 1 — Project Bootstrap

### Task 1: Initialize Next.js project with TypeScript and Tailwind CSS
- [ ] Run `npx create-next-app@latest` with App Router, TypeScript, Tailwind, ESLint.
- [ ] Configure `tailwind.config.ts` with the custom `garden`, `cream`, and `bark` colour palette from design.md §5.1.
- [ ] Add Inter font via `next/font/google` in root layout.
- [ ] Set up `globals.css` with base Tailwind directives and scrollbar styling.
- [ ] Verify: `npm run dev` starts without errors, landing page renders.

### Task 2: Install and configure dependencies
- [ ] Install: `prisma`, `@prisma/client`, `bcryptjs`, `@types/bcryptjs`, `jsonwebtoken`, `@types/jsonwebtoken`, `zod`, `framer-motion`, `lucide-react`.
- [ ] Install dev: `@types/node`.
- [ ] Run `npx prisma init` to create `prisma/schema.prisma` and `.env`.
- [ ] Create `.env.local` with `DATABASE_URL` and `JWT_SECRET` placeholders.
- [ ] Add `.env.local` to `.gitignore`.
- [ ] Verify: `npx prisma validate` passes (empty schema).

### Task 3: Define Prisma schema and run first migration
- [ ] Copy the full schema from design.md §2 into `prisma/schema.prisma`.
- [ ] Run `npx prisma migrate dev --name init` to create the initial migration.
- [ ] Create `src/lib/prisma.ts` as a singleton Prisma client (guard against hot-reload re-instantiation).
- [ ] Verify: `npx prisma studio` opens and shows all tables.

### Task 4: Seed database with plants and achievements
- [ ] Create `prisma/seed.ts` that upserts all 20 plants from design.md §6.1.
- [ ] Seed the 10 achievements from requirements.md §2.5.
- [ ] Add `"prisma": { "seed": "ts-node --compiler-options {\"module\":\"CommonJS\"} prisma/seed.ts" }` to `package.json`.
- [ ] Run `npx prisma db seed`.
- [ ] Verify: Prisma Studio shows 20 Plant rows and 10 Achievement rows.

---

## Phase 2 — Authentication

### Task 5: JWT auth helpers and middleware
- [ ] Create `src/lib/auth.ts` with:
  - `signToken(payload)` → JWT string (7-day expiry)
  - `verifyToken(token)` → decoded payload or null
  - `getAuthUser(request)` → user id from cookie or null
- [ ] Create `src/middleware.ts` that:
  - Reads `hg_token` cookie.
  - Redirects unauthenticated requests on protected routes to `/login`.
  - Redirects authenticated users away from `/login` and `/register` to `/dashboard`.
- [ ] Verify: middleware logic compiles without errors.

### Task 6: Register and Login API routes
- [ ] Create `src/lib/validations.ts` with Zod schemas: `RegisterSchema`, `LoginSchema`.
- [ ] Implement `POST /api/auth/register`:
  - Validate body with `RegisterSchema`.
  - Check email uniqueness; return 409 if duplicate.
  - Hash password with bcryptjs.
  - Create User in DB.
  - Sign JWT, set `hg_token` httpOnly cookie.
  - Return `{user: {id, name, email}}` with 201.
- [ ] Implement `POST /api/auth/login`:
  - Validate body, fetch user by email, compare hash.
  - On success: sign JWT, set cookie, return user.
  - On failure: return 401.
- [ ] Implement `POST /api/auth/logout`: clear cookie, return 200.
- [ ] Implement `GET /api/auth/me`: verify cookie, return user or 401.
- [ ] Verify with curl/Postman: register → 201, duplicate register → 409, login success → 200, login fail → 401.

### Task 7: Register and Login pages (UI)
- [ ] Create `src/app/(auth)/layout.tsx` with centred auth card layout (garden gradient background).
- [ ] Create `src/app/(auth)/register/page.tsx`:
  - Client component with form: name, email, password, confirm password.
  - Calls `POST /api/auth/register`; on success navigates to `/dashboard`.
  - Shows inline validation errors and loading state.
- [ ] Create `src/app/(auth)/login/page.tsx`:
  - Client component with email + password form.
  - Calls `POST /api/auth/login`; on success navigates to `/dashboard`.
- [ ] Style both pages with the design system (Card, Input, Button components).
- [ ] Verify: register a new user, then login — lands on `/dashboard`.

---

## Phase 3 — Layout Shell & Dashboard

### Task 8: Dashboard layout with Sidebar and TopBar
- [ ] Create `src/components/ui/` primitives: `Button.tsx`, `Card.tsx`, `Input.tsx`, `Badge.tsx`, `ProgressBar.tsx`, `Spinner.tsx`.
- [ ] Create `src/components/layout/Sidebar.tsx`:
  - Navigation links with Lucide icons.
  - Active route highlight.
  - Collapsible (desktop) / drawer (mobile).
  - Logout button at bottom.
- [ ] Create `src/components/layout/TopBar.tsx`:
  - Displays user name + avatar initial.
  - Today's date.
  - XP + Level pill.
- [ ] Create `src/app/(dashboard)/layout.tsx` wrapping all protected pages with Sidebar + TopBar.
- [ ] Verify: navigating to `/dashboard` shows the layout shell with sidebar.

### Task 9: Dashboard page (data + UI)
- [ ] Create `GET /api/stats/daily` returning: totalHabits, completedToday, pendingToday, completionPct, currentStreak, totalXP, level, recentAchievements (last 3), weeklyData (last 7 days count).
- [ ] Create `src/components/dashboard/StatCard.tsx` — animated number display.
- [ ] Create `src/components/dashboard/TodayChecklist.tsx` — inline habit complete/undo toggle.
- [ ] Create `src/components/dashboard/GardenPreview.tsx` — 4 most-mature plant cards.
- [ ] Create `src/components/dashboard/RecentAchievements.tsx`.
- [ ] Create `src/components/dashboard/WeeklyChart.tsx` — simple SVG/CSS bar chart.
- [ ] Assemble `src/app/(dashboard)/dashboard/page.tsx` as a Server Component fetching data.
- [ ] Verify: dashboard shows real data after completing a habit.

---

## Phase 4 — Habit Management

### Task 10: Habits API (CRUD)
- [ ] Add `HabitSchema` and `HabitUpdateSchema` to `src/lib/validations.ts`.
- [ ] Implement `GET /api/habits`: return all active habits for the auth user, with today's completion status and current streak.
- [ ] Implement `POST /api/habits`: create habit, initialize `UserStreak` record.
- [ ] Implement `GET /api/habits/[id]`: return single habit (ownership check).
- [ ] Implement `PATCH /api/habits/[id]`: update habit fields.
- [ ] Implement `DELETE /api/habits/[id]`: soft-delete (`isActive = false`) or hard delete with cascade.
- [ ] Verify via API tests: CRUD works, unauthorized access returns 403.

### Task 11: Habit completion API with XP and achievement logic
- [ ] Implement `POST /api/habits/[id]/complete`:
  - Insert `HabitCompletion` (idempotent — catch unique constraint).
  - Add 10 XP to User.totalXP.
  - Recalculate streak for the habit and update `UserStreak`.
  - Check and award streak milestone bonuses (GAM-03).
  - Check and award daily bonus (GAM-02) via `DailyGoal` upsert.
  - Trigger garden sync (call garden logic).
  - Check and grant any newly earned achievements.
  - Return `{xpGained, totalXP, level, newAchievements, streakBonus}`.
- [ ] Implement `DELETE /api/habits/[id]/complete`:
  - Delete today's `HabitCompletion`.
  - Deduct 10 XP (floor 0).
  - Recalculate streak.
  - Reverse daily bonus if applicable.
  - Re-sync garden.
  - Return updated totals.
- [ ] Create `src/lib/xp.ts`: `addXP`, `deductXP`, `computeLevel`.
- [ ] Create `src/lib/streak.ts`: `recalculateStreak(habitId)`.
- [ ] Create `src/lib/achievements.ts`: `checkAndGrantAchievements(userId)`.
- [ ] Create `src/lib/garden.ts`: `syncGarden(userId)`.
- [ ] Verify: completing a habit increments XP, garden updates, achievements fire once only.

### Task 12: Habits list page
- [ ] Create `src/components/habits/HabitCard.tsx`:
  - Shows name, category badge, frequency, streak, today's completion status.
  - Edit and Delete buttons.
  - Animated complete checkbox.
- [ ] Create `src/components/habits/HabitList.tsx` with filter bar (All / Pending / Completed, category dropdown).
- [ ] Create `src/app/(dashboard)/habits/page.tsx` — Server Component fetching habits list.
- [ ] Implement optimistic UI: checkbox toggles instantly, API call in background, reverts on error.
- [ ] Verify: habits list shows, filtering works, completion toggles persist on refresh.

### Task 13: Add and Edit Habit pages
- [ ] Create `src/components/habits/HabitForm.tsx` — reusable form for create/edit.
  - Fields: name, description, category (select), frequency (radio), dailyGoal (number).
  - Zod client-side validation.
- [ ] Create `src/app/(dashboard)/habits/new/page.tsx`.
- [ ] Create `src/app/(dashboard)/habits/[id]/edit/page.tsx` — pre-fills form from API.
- [ ] Verify: create a habit → appears in list; edit a habit → changes persist.

---

## Phase 5 — Virtual Garden

### Task 14: Garden API and sync logic
- [ ] Implement `GET /api/garden`: return all 20 plants with `locked/unlocked` status, current stage, XP thresholds, and progress to next stage.
- [ ] Implement `POST /api/garden/sync`: runs the garden sync algorithm from design.md §9 and returns updated `UserPlant` records.
- [ ] Verify: after earning enough XP plants unlock and stages advance correctly.

### Task 15: Garden page UI
- [ ] Create `src/components/garden/GardenBackground.tsx` — SVG/CSS background that shifts based on mature plant count tier.
- [ ] Create `src/components/garden/PlantCard.tsx`:
  - Emoji at appropriate scale.
  - Stage label with stage-specific Framer Motion animation.
  - XP progress bar toward next stage.
  - Hover tooltip with stage details.
  - Locked state: grayscale + lock icon + XP requirement.
- [ ] Create `src/components/garden/GardenGrid.tsx` — responsive grid of PlantCards.
- [ ] Add motivational message banner based on XP tier.
- [ ] Create `src/app/(dashboard)/garden/page.tsx`.
- [ ] Verify: garden renders all 20 plants; unlocked ones show correct stage; locked ones show threshold.

---

## Phase 6 — Progress & Statistics

### Task 16: Statistics API
- [ ] Implement `GET /api/stats/weekly`: last 7 days with daily completion counts.
- [ ] Implement `GET /api/stats/monthly`: last 30 days with daily completion counts (for heatmap).
- [ ] Implement `GET /api/stats/habits/[id]`: totalCompletions, currentStreak, longestStreak, firstCompletedDate, completionsByMonth.
- [ ] Verify: endpoints return accurate aggregated data.

### Task 17: Progress page UI
- [ ] Create `src/components/progress/WeeklyBarChart.tsx` — 7-day bar chart (pure CSS or lightweight SVG).
- [ ] Create `src/components/progress/MonthlyHeatmap.tsx` — 30-cell calendar grid with intensity colour.
- [ ] Create `src/components/progress/HabitStatsTable.tsx` — per-habit stats rows.
- [ ] Create `src/app/(dashboard)/progress/page.tsx`.
- [ ] Verify: charts reflect actual completion history.

---

## Phase 7 — Achievements

### Task 18: Achievements page
- [ ] Implement `GET /api/achievements`: all 10 achievements with earned status and earnedAt date.
- [ ] Create `src/components/achievements/AchievementCard.tsx`:
  - Earned: coloured icon, name, description, earn date.
  - Unearned: greyed out, condition shown, progress hint.
- [ ] Create `src/app/(dashboard)/achievements/page.tsx`.
- [ ] Verify: achievements earned via habit completion appear as earned.

---

## Phase 8 — Profile & Settings

### Task 19: Profile and Settings pages
- [ ] Implement `PATCH /api/profile`: update name and avatarColour.
- [ ] Implement `PATCH /api/profile/password`: verify current password, hash new password, update.
- [ ] Create `src/app/(dashboard)/profile/page.tsx`:
  - Display name, email, avatar, XP, level, member since.
  - Edit name and avatar colour inline.
- [ ] Create `src/app/(dashboard)/settings/page.tsx`:
  - Change password form.
  - Account info display.
- [ ] Verify: profile changes persist; password change requires correct current password.

---

## Phase 9 — Landing Page & Polish

### Task 20: Landing page
- [ ] Create `src/app/page.tsx` — public marketing landing page:
  - Hero section with app name, tagline, CTA buttons (Get Started / Login).
  - Feature highlights section (3–4 feature cards).
  - How it works section (3 steps).
  - Garden preview screenshot / mockup.
  - Footer.
- [ ] Apply Framer Motion scroll-reveal animations.
- [ ] Verify: landing page renders without auth, links to register/login work.

### Task 21: Global polish and production readiness
- [ ] Add `src/app/loading.tsx` and per-segment `loading.tsx` for Suspense boundaries.
- [ ] Add `src/app/error.tsx` and per-segment `error.tsx` for error boundaries.
- [ ] Add `src/app/not-found.tsx`.
- [ ] Ensure all pages are fully responsive (375 px mobile).
- [ ] Add toast notification system for XP gains and achievement unlocks (Framer Motion slide-in).
- [ ] Review all forms for accessibility (labels, aria attributes).
- [ ] Run `npm run build` and fix all TypeScript/ESLint errors.
- [ ] Verify: `npm run build` exits 0.

---

## Phase 10 — End-to-End Verification

### Task 22: Full feature verification checklist
- [ ] Register new user → lands on dashboard with empty garden (1 plant: Daisy at Seed stage since XP=0 < 50 threshold → actually unlocks at 0, so Daisy should be in Seed stage).
- [ ] Create 3 habits across different categories.
- [ ] Complete all 3 habits → XP = 30 + 20 daily bonus = 50; Daisy advances to Sprout; Sunflower unlocks at Seed.
- [ ] Dashboard shows updated stats, garden preview, 100% completion.
- [ ] Progress page shows correct bar chart.
- [ ] Achievements page shows "First Seed", "Perfect Day" (100%) as earned.
- [ ] Edit a habit and verify changes appear.
- [ ] Delete a habit and verify it disappears.
- [ ] Log out and verify redirect to login.
- [ ] Log back in and verify all data persists.
- [ ] Verify mobile layout at 375 px viewport.

---

## Dependency Order (Critical Path)

```
1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9
                              ↓
                    10 → 11 → 12 → 13
                              ↓
                    14 → 15
                              ↓
                    16 → 17
                              ↓
                    18 → 19 → 20 → 21 → 22
```

Tasks within the same phase that have no dependency on each other (e.g. 16 and 18 after phase 5) can be developed in parallel.
