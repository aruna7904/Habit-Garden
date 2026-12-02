# Requirements — Habit Garden

## 1. Product Overview

Habit Garden is a gamified, full-stack habit-tracking web application.  
Users build real-world daily habits while simultaneously growing a virtual garden.  
Every completed habit awards XP that makes seeds sprout, plants mature, and new species unlock.  
The application targets individuals who want accountability and visual motivation — particularly B.Tech CS final-year project demonstration quality.

---

## 2. Functional Requirements

### 2.1 Authentication (Module 1)

| ID | Requirement |
|----|-------------|
| AUTH-01 | A visitor can register with name, email, and password. |
| AUTH-02 | Passwords are hashed with bcrypt (cost ≥ 12) before storage. |
| AUTH-03 | A registered user can log in with email + password and receive a session. |
| AUTH-04 | Sessions are managed via JWT stored in an httpOnly cookie; no plaintext token exposure. |
| AUTH-05 | A logged-in user can log out, which invalidates the session cookie. |
| AUTH-06 | All dashboard, habit, garden, progress, achievements, and settings pages require authentication; unauthenticated requests redirect to `/login`. |
| AUTH-07 | A user can view and update their display name and avatar colour on the Profile page. |
| AUTH-08 | Email addresses must be unique across the system. |

### 2.2 Habit Management (Module 2)

| ID | Requirement |
|----|-------------|
| HAB-01 | A user can create a habit with: name (required), description (optional), category (required — one of: Health, Fitness, Learning, Mindfulness, Productivity, Other), frequency (Daily or Weekly), and daily goal count (default 1). |
| HAB-02 | A user can edit any of the fields of their own habit. |
| HAB-03 | A user can delete their own habit; all associated completion records are cascade-deleted. |
| HAB-04 | The habits list page shows all habits with their category, frequency, today's completion status, and current streak. |
| HAB-05 | Habits are filterable by category and by completion status (All / Pending / Completed). |
| HAB-06 | A user can mark a habit as complete for today; this action is idempotent — the second mark on the same habit+date has no effect. |
| HAB-07 | A user can un-mark a habit as complete for today (undo within the same calendar day). |
| HAB-08 | Weekly-frequency habits track completion per ISO week number instead of per calendar day. |

### 2.3 Habit Tracking (Module 3)

| ID | Requirement |
|----|-------------|
| TRK-01 | The dashboard shows today's completion count, pending count, and percentage. |
| TRK-02 | The Progress page shows a 7-day bar chart of daily completion counts (current week). |
| TRK-03 | The Progress page shows a 30-day heatmap-style calendar indicating completion intensity. |
| TRK-04 | Current streak is computed as the longest consecutive streak of days where the user completed ≥ 1 habit, ending on today or yesterday. |
| TRK-05 | Longest streak is the all-time maximum streak for each habit. |
| TRK-06 | The Progress page shows per-habit statistics: total completions, current streak, longest streak, and first completed date. |
| TRK-07 | Weekly and monthly aggregated completion statistics are displayed on the Progress page. |

### 2.4 Virtual Garden (Module 4)

| ID | Requirement |
|----|-------------|
| GAR-01 | Each user starts with an empty garden (bare soil) on registration. |
| GAR-02 | A catalog of 20 plants/trees/flowers exists in the database, each with: name, emoji representation, XP threshold to unlock, growth stages (seed → sprout → young → mature), and category tag. |
| GAR-03 | XP earned from habit completions (see GAM-01) accumulates in the user's profile. |
| GAR-04 | When a user's total XP crosses a plant's unlock threshold, that plant is automatically added to the user's garden as a `seed` stage. |
| GAR-05 | Each plant has four numeric XP milestones (stage_xp): seed unlocked at threshold, sprout at threshold+50, young at threshold+150, mature at threshold+350. Growth stage advances automatically when user XP passes each milestone. |
| GAR-06 | The Garden page renders each unlocked plant as an interactive card showing: plant emoji, name, current stage label, an animated progress bar toward the next stage, and a hover tooltip with stage details. |
| GAR-07 | Locked plants are shown as greyed-out silhouettes with the XP requirement displayed. |
| GAR-08 | The garden background reflects the user's overall progress (empty soil → sparse seedlings → lush garden) based on the count of mature plants. |
| GAR-09 | Motivational messages update based on current XP tier. |
| GAR-10 | All garden state is persisted in PostgreSQL; no client-side simulation. |

### 2.5 Gamification (Module 5)

| ID | Requirement |
|----|-------------|
| GAM-01 | Completing a habit awards **10 XP**. Un-completing a habit within the same day deducts 10 XP (floor: 0). |
| GAM-02 | Each calendar day a user completes all their habits (100 % daily completion) awards a **Daily Bonus of 20 XP**, once per day. |
| GAM-03 | Maintaining a streak of exactly 7, 14, 30, 60, or 100 days awards a one-time **Streak Bonus of 50 XP** per milestone. |
| GAM-04 | User level = floor(totalXP / 100) + 1; displayed everywhere XP is shown. |
| GAM-05 | No XP is awarded more than once for the same habit+date combination. |
| GAM-06 | Achievements are defined in a static seed list (see §6.3). |
| GAM-07 | Achievements are granted automatically and exactly once per user when the trigger condition is first met. |
| GAM-08 | The Achievements page lists all achievements; earned ones show earn date, unearned ones show the condition. |

**Defined Achievements**

| Slug | Name | Condition |
|------|------|-----------|
| `first-seed` | First Seed | Complete first habit ever |
| `green-beginner` | Green Beginner | Complete 5 habits total |
| `streak-week` | Growing Strong | Maintain a 7-day streak |
| `garden-lover` | Garden Lover | Unlock 5 plants |
| `streak-month` | Consistency Champion | Maintain a 30-day streak |
| `century-xp` | Century Club | Reach 100 XP |
| `level-5` | Rising Gardener | Reach Level 5 |
| `all-daily` | Perfect Day | Complete 100 % of habits in one day |
| `habit-10` | Habit Builder | Create 10 habits |
| `mature-plant` | Full Bloom | Grow any plant to mature stage |

### 2.6 Dashboard (Module 6)

| ID | Requirement |
|----|-------------|
| DASH-01 | Displays: welcome greeting with user name and today's date. |
| DASH-02 | Stat cards: Total Habits, Completed Today, Pending Today, Daily %, Current Streak, Total XP, Level. |
| DASH-03 | Today's habit checklist with inline complete/un-complete toggle. |
| DASH-04 | Virtual garden mini-preview (top 4 most-mature plants). |
| DASH-05 | Recent achievements panel (last 3 earned). |
| DASH-06 | Weekly progress bar chart (compact, last 7 days). |

---

## 3. Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| NFR-01 | All API routes validate input with Zod; invalid requests return 400 with structured error messages. |
| NFR-02 | API routes that mutate data verify the JWT and confirm the resource belongs to the requesting user before acting. |
| NFR-03 | The UI is responsive: fully usable on 375 px mobile, 768 px tablet, and 1280 px+ desktop. |
| NFR-04 | Core pages reach a Lighthouse performance score ≥ 80 in production build. |
| NFR-05 | Prisma migrations are version-controlled under `prisma/migrations/`. |
| NFR-06 | Environment secrets (DATABASE_URL, JWT_SECRET) live in `.env.local` only; never committed. |
| NFR-07 | The application builds without TypeScript errors (`tsc --noEmit` passes). |
| NFR-08 | Loading states are shown for every async data fetch; error states display user-friendly messages. |

---

## 4. Pages & Routes

| Route | Page | Auth Required |
|-------|------|---------------|
| `/` | Landing | No |
| `/login` | Login | No (redirect to `/dashboard` if already authed) |
| `/register` | Register | No |
| `/dashboard` | Dashboard | Yes |
| `/habits` | My Habits | Yes |
| `/habits/new` | Add Habit | Yes |
| `/habits/[id]/edit` | Edit Habit | Yes |
| `/garden` | Virtual Garden | Yes |
| `/progress` | Progress & Statistics | Yes |
| `/achievements` | Achievements | Yes |
| `/profile` | User Profile | Yes |
| `/settings` | Settings | Yes |
| `/api/auth/*` | Auth API | — |
| `/api/habits/*` | Habits API | — |
| `/api/garden/*` | Garden API | — |
| `/api/achievements/*` | Achievements API | — |
| `/api/stats/*` | Statistics API | — |

---

## 5. Constraints

- Next.js App Router only (no Pages Router).
- No external CSS frameworks other than Tailwind CSS.
- No third-party auth providers (Auth.js / NextAuth) — custom JWT implementation.
- PostgreSQL as the sole database; no SQLite, no in-memory stores.
- All data mutations go through Next.js API routes or Server Actions; no direct DB calls from client components.
