# 🌱 Habit Garden

A gamified habit tracker where every completed habit grows a real plant in your virtual garden.

Built as a B.Tech Computer Science final-year project.

## ✨ Features

- **Habit Tracking** — create daily/weekly habits, complete them, build streaks
- **Virtual Garden** — interactive visual scene where your plants grow through 4 stages
- **XP & Levels** — earn XP for every completion, level up, unlock 20 unique plants
- **Achievements** — 10 badges for milestones (streaks, plant unlocks, perfect days)
- **Progress Analytics** — weekly bar chart and 30-day heatmap
- **Secure Auth** — JWT-based authentication with httpOnly cookies

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 |
| Backend | Next.js API Routes · Prisma 5 ORM |
| Database | PostgreSQL 16 |
| Auth | Custom JWT via `jose` · bcryptjs |
| Animations | Framer Motion |
| Icons | Lucide React |

## 🚀 Local Development

### Prerequisites
- Node.js 22+
- Docker Desktop (for PostgreSQL)

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/habit-garden.git
cd habit-garden

# 2. Install dependencies
npm install

# 3. Start PostgreSQL
docker run -d \
  --name habit-garden-db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=habit_garden \
  -p 5432:5432 \
  postgres:16-alpine

# 4. Set up environment
cp .env.example .env.local
# Edit .env.local with your DATABASE_URL and JWT_SECRET

# 5. Run migrations and seed
npx prisma migrate deploy
npx prisma db seed

# 6. Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 🌐 Deploy to Vercel + Neon

### 1. Create a Neon PostgreSQL database
- Sign up at [neon.tech](https://neon.tech)
- Create project → copy the connection string

### 2. Push schema to Neon
```bash
DATABASE_URL="your-neon-url" npx prisma migrate deploy
DATABASE_URL="your-neon-url" npx prisma db seed
```

### 3. Deploy to Vercel
- Push this repo to GitHub
- Import at [vercel.com](https://vercel.com)
- Add environment variables:
  - `DATABASE_URL` — your Neon connection string
  - `JWT_SECRET` — a random 32+ character string

## 📁 Project Structure

```
habit-garden/
├── app/                    # Next.js App Router pages + API routes
│   ├── (auth)/            # Login, Register pages
│   ├── (dashboard)/       # Protected dashboard pages
│   └── api/               # API routes (auth, habits, garden, stats)
├── components/
│   ├── ui/                # Button, Input, Card, Toast, Modal...
│   ├── layout/            # Sidebar, TopBar, MobileNav
│   ├── garden/            # GardenScene, GardenGrid, PlantCard, VisualPlant
│   ├── habits/            # HabitCard, HabitList, HabitForm
│   ├── dashboard/         # StatCard, WeeklyChart, GardenPreview...
│   ├── progress/          # WeeklyBarChart, MonthlyHeatmap, HabitStatsTable
│   └── achievements/      # AchievementCard
├── lib/                   # Prisma, auth, xp, streak, garden, achievements
├── prisma/
│   ├── schema.prisma      # 9 database models
│   ├── seed.ts            # 20 plants + 10 achievements
│   └── migrations/        # Version-controlled SQL migrations
└── scripts/               # Automated test scripts
```

## 🗄 Database Models

`User` · `Habit` · `HabitCompletion` · `UserStreak` · `Plant` · `UserPlant` · `Achievement` · `UserAchievement` · `DailyGoal`

## 📊 Garden Plants

20 unique plants unlocked by earning XP — from 🌼 Daisy (0 XP) to ✨ Golden Tree (3000 XP), each growing through Seed → Sprout → Young → Mature stages.
