# Design — Habit Garden

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                      Browser                            │
│  Next.js App Router (React Server + Client Components)  │
│  Tailwind CSS  │  Framer Motion  │  Lucide React        │
└────────────────────────┬────────────────────────────────┘
                         │  HTTP / Server Actions
┌────────────────────────▼────────────────────────────────┐
│              Next.js API Routes  (/api/*)               │
│         Zod validation  │  JWT auth middleware          │
└────────────────────────┬────────────────────────────────┘
                         │  Prisma Client
┌────────────────────────▼────────────────────────────────┐
│                   PostgreSQL Database                   │
└─────────────────────────────────────────────────────────┘
```

**Rendering strategy**
- Server Components fetch data directly via Prisma where the route is auth-protected and data is user-specific.
- Client Components handle interactivity (toggles, animations, charts).
- API routes handle all mutations and are consumed by Client Components via `fetch`.

---

## 2. Database Schema (Prisma)

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String   @id @default(cuid())
  name          String
  email         String   @unique
  passwordHash  String
  avatarColour  String   @default("#4ade80")
  totalXP       Int      @default(0)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  habits           Habit[]
  completions      HabitCompletion[]
  streaks          UserStreak[]
  userPlants       UserPlant[]
  userAchievements UserAchievement[]
  dailyGoals       DailyGoal[]
}

model Habit {
  id          String    @id @default(cuid())
  userId      String
  name        String
  description String?
  category    Category  @default(Other)
  frequency   Frequency @default(Daily)
  dailyGoal   Int       @default(1)
  isActive    Boolean   @default(true)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  user        User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  completions HabitCompletion[]
  streak      UserStreak?

  @@index([userId])
}

model HabitCompletion {
  id          String   @id @default(cuid())
  habitId     String
  userId      String
  completedOn DateTime @db.Date   // date only — no time component
  xpAwarded   Int      @default(10)
  createdAt   DateTime @default(now())

  habit Habit @relation(fields: [habitId], references: [id], onDelete: Cascade)
  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([habitId, completedOn])   // prevents duplicate completion
  @@index([userId, completedOn])
}

model UserStreak {
  id            String   @id @default(cuid())
  userId        String
  habitId       String   @unique
  currentStreak Int      @default(0)
  longestStreak Int      @default(0)
  lastStreakDate DateTime? @db.Date
  updatedAt     DateTime @updatedAt

  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  habit Habit @relation(fields: [habitId], references: [id], onDelete: Cascade)

  @@index([userId])
}

model Plant {
  id          String  @id @default(cuid())
  slug        String  @unique
  name        String
  emoji       String
  description String
  xpThreshold Int     // XP needed to unlock
  category    String  // e.g. "Flower", "Tree", "Herb"
  sortOrder   Int     @default(0)

  userPlants UserPlant[]
}

model UserPlant {
  id           String      @id @default(cuid())
  userId       String
  plantId      String
  stage        GrowthStage @default(Seed)
  unlockedAt   DateTime    @default(now())
  updatedAt    DateTime    @updatedAt

  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  plant Plant @relation(fields: [plantId], references: [id])

  @@unique([userId, plantId])
  @@index([userId])
}

model Achievement {
  id          String @id @default(cuid())
  slug        String @unique
  name        String
  description String
  icon        String // emoji or icon name
  condition   String // human-readable condition

  userAchievements UserAchievement[]
}

model UserAchievement {
  id            String   @id @default(cuid())
  userId        String
  achievementId String
  earnedAt      DateTime @default(now())

  user        User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  achievement Achievement @relation(fields: [achievementId], references: [id])

  @@unique([userId, achievementId])
  @@index([userId])
}

model DailyGoal {
  id           String   @id @default(cuid())
  userId       String
  date         DateTime @db.Date
  targetCount  Int
  completedCount Int   @default(0)
  bonusAwarded Boolean @default(false)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, date])
  @@index([userId])
}

enum Category {
  Health
  Fitness
  Learning
  Mindfulness
  Productivity
  Other
}

enum Frequency {
  Daily
  Weekly
}

enum GrowthStage {
  Seed
  Sprout
  Young
  Mature
}
```

---

## 3. API Design

All routes return `application/json`. Auth routes set/clear an `hg_token` httpOnly cookie.

### 3.1 Auth

| Method | Path | Body | Response |
|--------|------|------|----------|
| POST | `/api/auth/register` | `{name, email, password}` | `{user}` + set cookie |
| POST | `/api/auth/login` | `{email, password}` | `{user}` + set cookie |
| POST | `/api/auth/logout` | — | clear cookie |
| GET | `/api/auth/me` | — | `{user}` or 401 |

### 3.2 Habits

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/habits` | List user's habits with today's status |
| POST | `/api/habits` | Create habit |
| GET | `/api/habits/[id]` | Get single habit |
| PATCH | `/api/habits/[id]` | Update habit |
| DELETE | `/api/habits/[id]` | Delete habit |
| POST | `/api/habits/[id]/complete` | Mark complete for today |
| DELETE | `/api/habits/[id]/complete` | Un-mark complete for today |

### 3.3 Garden

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/garden` | Get user's garden (all plants, locked + unlocked) |
| POST | `/api/garden/sync` | Recalculate plant stages from current XP (called after XP changes) |

### 3.4 Achievements

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/achievements` | All achievements with earned status |

### 3.5 Statistics

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/stats/daily?date=YYYY-MM-DD` | Day summary |
| GET | `/api/stats/weekly` | Last 7 days |
| GET | `/api/stats/monthly` | Last 30 days |
| GET | `/api/stats/habits/[id]` | Per-habit stats |

### 3.6 Profile

| Method | Path | Description |
|--------|------|-------------|
| PATCH | `/api/profile` | Update name / avatarColour |
| PATCH | `/api/profile/password` | Change password |

---

## 4. Frontend Architecture

### 4.1 Directory Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx          ← sidebar + nav shell
│   │   ├── dashboard/page.tsx
│   │   ├── habits/
│   │   │   ├── page.tsx
│   │   │   ├── new/page.tsx
│   │   │   └── [id]/edit/page.tsx
│   │   ├── garden/page.tsx
│   │   ├── progress/page.tsx
│   │   ├── achievements/page.tsx
│   │   ├── profile/page.tsx
│   │   └── settings/page.tsx
│   ├── api/
│   │   ├── auth/
│   │   │   ├── register/route.ts
│   │   │   ├── login/route.ts
│   │   │   ├── logout/route.ts
│   │   │   └── me/route.ts
│   │   ├── habits/
│   │   │   ├── route.ts
│   │   │   └── [id]/
│   │   │       ├── route.ts
│   │   │       └── complete/route.ts
│   │   ├── garden/
│   │   │   ├── route.ts
│   │   │   └── sync/route.ts
│   │   ├── achievements/route.ts
│   │   ├── stats/
│   │   │   ├── daily/route.ts
│   │   │   ├── weekly/route.ts
│   │   │   ├── monthly/route.ts
│   │   │   └── habits/[id]/route.ts
│   │   └── profile/
│   │       ├── route.ts
│   │       └── password/route.ts
│   ├── layout.tsx              ← root layout
│   ├── page.tsx                ← landing page
│   └── globals.css
├── components/
│   ├── ui/                     ← primitive components
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Badge.tsx
│   │   ├── ProgressBar.tsx
│   │   ├── Modal.tsx
│   │   └── Spinner.tsx
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   └── MobileNav.tsx
│   ├── habits/
│   │   ├── HabitCard.tsx
│   │   ├── HabitForm.tsx
│   │   ├── HabitList.tsx
│   │   └── HabitCheckbox.tsx
│   ├── garden/
│   │   ├── GardenGrid.tsx
│   │   ├── PlantCard.tsx
│   │   ├── GardenBackground.tsx
│   │   └── PlantTooltip.tsx
│   ├── dashboard/
│   │   ├── StatCard.tsx
│   │   ├── TodayChecklist.tsx
│   │   ├── GardenPreview.tsx
│   │   ├── RecentAchievements.tsx
│   │   └── WeeklyChart.tsx
│   ├── progress/
│   │   ├── WeeklyBarChart.tsx
│   │   ├── MonthlyHeatmap.tsx
│   │   └── HabitStatsTable.tsx
│   └── achievements/
│       └── AchievementCard.tsx
├── lib/
│   ├── prisma.ts               ← singleton Prisma client
│   ├── auth.ts                 ← JWT helpers
│   ├── xp.ts                   ← XP and level calculations
│   ├── streak.ts               ← streak calculation logic
│   ├── garden.ts               ← plant unlock / stage logic
│   ├── achievements.ts         ← achievement check logic
│   └── validations.ts          ← Zod schemas
├── hooks/
│   ├── useAuth.ts
│   ├── useHabits.ts
│   └── useGarden.ts
├── types/
│   └── index.ts
└── middleware.ts               ← route protection
```

### 4.2 State Management

No external state manager. Each page fetches its own data server-side where possible.  
Client components use `useState` + `useEffect` + `fetch` for mutations and real-time UI updates.  
After every mutation the relevant page data is re-fetched using `router.refresh()` or SWR-style revalidation.

---

## 5. Visual Design System

### 5.1 Colour Palette (Tailwind custom config)

```js
// tailwind.config.ts
colors: {
  garden: {
    50:  '#f0fdf4',   // soft page background
    100: '#dcfce7',   // card background
    200: '#bbf7d0',   // hover tints
    300: '#86efac',   // progress bars
    400: '#4ade80',   // primary accent
    500: '#22c55e',   // primary buttons
    600: '#16a34a',   // dark primary
    700: '#15803d',   // sidebar active
    800: '#166534',   // text on light
    900: '#14532d',   // deep heading
  },
  cream: {
    50:  '#fefce8',
    100: '#fef9c3',
  },
  bark: {
    100: '#fef3c7',
    500: '#92400e',
    700: '#78350f',
  }
}
```

### 5.2 Typography

| Role | Class |
|------|-------|
| Page heading | `text-3xl font-bold text-garden-900` |
| Section heading | `text-xl font-semibold text-garden-800` |
| Body | `text-sm text-gray-700` |
| Muted | `text-xs text-gray-500` |
| Stat number | `text-4xl font-extrabold text-garden-600` |

Font: Inter (Google Fonts via `next/font`).

### 5.3 Component Tokens

- **Card**: `bg-white rounded-2xl shadow-sm border border-garden-100 p-6`
- **Button primary**: `bg-garden-500 hover:bg-garden-600 text-white rounded-xl px-5 py-2.5 font-medium transition`
- **Button ghost**: `border border-garden-300 text-garden-700 hover:bg-garden-50 rounded-xl px-5 py-2.5`
- **Input**: `border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-garden-400 outline-none`
- **Badge**: `inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium`

### 5.4 Sidebar

- Fixed left, 240 px wide on desktop.
- Collapsible to icon-only (64 px) via toggle button.
- On mobile: hidden by default, slides in as a drawer.
- Items: Dashboard, My Habits, Virtual Garden, Progress, Achievements, Profile, Settings.
- Each item has a Lucide icon + label + active indicator (left border garden-500).

### 5.5 Garden Visual Language

**Growth stage emoji map**  
(Applied as CSS `text-5xl` on PlantCard)

| Stage | Visual treatment |
|-------|-----------------|
| Seed | Desaturated, tiny (scale-75) |
| Sprout | Normal scale, slight sway animation |
| Young | Larger (scale-110), gentle bob |
| Mature | Full size, glow ring, shimmer animation |

**Garden background tiers** (based on mature plant count)

| Mature count | Background class |
|-------------|-----------------|
| 0 | Brown soil texture gradient |
| 1–2 | Light green with scattered leaves |
| 3–5 | Lush green with flower pattern |
| 6+ | Deep green with animated butterflies |

### 5.6 Animations (Framer Motion)

| Trigger | Animation |
|---------|-----------|
| Page enter | `initial: { opacity: 0, y: 20 }` → `animate: { opacity: 1, y: 0 }` over 0.4 s |
| Habit completion | Checkmark scales in with spring, card flashes garden-100 |
| XP gain | XP counter increments with number roll animation |
| Plant unlock | Card flips / scales up with particle burst |
| Achievement earn | Slide-in toast from top-right |
| Progress bar fill | Width animates with ease-out over 0.8 s |

---

## 6. Seed Data

### 6.1 Plant Catalog (20 plants)

| # | Slug | Name | Emoji | XP Threshold | Category |
|---|------|------|-------|-------------|----------|
| 1 | `daisy` | Daisy | 🌼 | 0 | Flower |
| 2 | `sunflower` | Sunflower | 🌻 | 50 | Flower |
| 3 | `rose` | Rose | 🌹 | 100 | Flower |
| 4 | `tulip` | Tulip | 🌷 | 150 | Flower |
| 5 | `cherry-blossom` | Cherry Blossom | 🌸 | 200 | Tree |
| 6 | `herb-mint` | Mint | 🌿 | 250 | Herb |
| 7 | `cactus` | Cactus | 🌵 | 300 | Succulent |
| 8 | `bamboo` | Bamboo | 🎋 | 400 | Tree |
| 9 | `mushroom` | Mushroom | 🍄 | 500 | Fungi |
| 10 | `fern` | Fern | 🌱 | 600 | Herb |
| 11 | `palm-tree` | Palm Tree | 🌴 | 700 | Tree |
| 12 | `maple-tree` | Maple Tree | 🍁 | 800 | Tree |
| 13 | `lotus` | Lotus | 🪷 | 900 | Flower |
| 14 | `four-leaf-clover` | Lucky Clover | 🍀 | 1000 | Herb |
| 15 | `bonsai` | Bonsai | 🎍 | 1200 | Tree |
| 16 | `lavender` | Lavender | 💜 | 1400 | Flower |
| 17 | `oak-tree` | Oak Tree | 🌳 | 1600 | Tree |
| 18 | `rainbow-flower` | Rainbow Flower | 🌈 | 2000 | Flower |
| 19 | `crystal-plant` | Crystal Plant | 💎 | 2500 | Rare |
| 20 | `golden-tree` | Golden Tree | ✨ | 3000 | Rare |

### 6.2 Achievement Seed

See requirements.md §2.5 for the full list (10 achievements).

### 6.3 XP Business Rules Summary

```
Complete habit:        +10 XP
Undo completion:       -10 XP  (min 0)
100% daily bonus:      +20 XP  (once per day)
7-day streak bonus:    +50 XP  (once per milestone)
14-day streak bonus:   +50 XP
30-day streak bonus:   +50 XP
60-day streak bonus:   +50 XP
100-day streak bonus:  +50 XP
Level formula:         floor(totalXP / 100) + 1
```

---

## 7. Security Design

| Concern | Approach |
|---------|----------|
| Password storage | bcryptjs, saltRounds = 12 |
| Session token | JWT (HS256), signed with JWT_SECRET, 7-day expiry |
| Cookie | httpOnly, Secure (prod), SameSite=Lax |
| Route protection | `middleware.ts` reads cookie, redirects unauthenticated users |
| API authorization | Every mutating route re-validates JWT and asserts `resource.userId === jwt.sub` |
| Input validation | Zod schemas on every API route body/query |
| SQL injection | Prisma parameterized queries — no raw SQL |
| XSS | No `dangerouslySetInnerHTML`; all user strings rendered as text nodes |

---

## 8. Environment Variables

```env
# .env.local (never committed)
DATABASE_URL="postgresql://user:password@localhost:5432/habit_garden"
JWT_SECRET="a-long-random-string-min-32-chars"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NODE_ENV="development"
```

---

## 9. Key Business Logic Details

### Streak Calculation

```
For each habit H:
  Sort completions by completedOn DESC
  currentStreak = 0
  expected = today (or yesterday if today not yet completed)
  for each completion date D in sorted order:
    if D == expected:
      currentStreak++
      expected = D - 1 day
    else:
      break
  longestStreak = max(longestStreak, currentStreak)
```

### Garden Sync Algorithm (called after every XP change)

```
For each Plant P ordered by xpThreshold ASC:
  if user.totalXP >= P.xpThreshold:
    upsert UserPlant(userId, plantId) with stage = computeStage(user.totalXP, P)
  
computeStage(xp, plant):
  delta = xp - plant.xpThreshold
  if delta >= 350 → Mature
  if delta >= 150 → Young
  if delta >=  50 → Sprout
  else            → Seed
```

### Daily Bonus Check (called after habit completion)

```
count = HabitCompletion.count where userId=U and completedOn=today
total = Habit.count where userId=U and isActive=true
if count == total AND DailyGoal.bonusAwarded == false for today:
  user.totalXP += 20
  DailyGoal.bonusAwarded = true
```
