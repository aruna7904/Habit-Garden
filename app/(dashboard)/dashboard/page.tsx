import { redirect } from "next/navigation";
import Link from "next/link";
import { Plus } from "lucide-react";
import { getAuthUserFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Card               from "@/components/ui/Card";
import StatCard           from "@/components/dashboard/StatCard";
import TodayChecklist     from "@/components/dashboard/TodayChecklist";
import GardenPreview      from "@/components/dashboard/GardenPreview";
import RecentAchievements from "@/components/dashboard/RecentAchievements";
import WeeklyChart        from "@/components/dashboard/WeeklyChart";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const authUser = await getAuthUserFromCookies();
  if (!authUser) redirect("/login");

  const userId   = authUser.sub;
  const msPerDay = 86_400_000;

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  // ── Parallel fetches ──────────────────────────────────────────────────────
  const [user, habits, recentCompletionsRaw, weeklyRaw, recentAchievements, userPlants] =
    await Promise.all([
      // User
      prisma.user.findUnique({
        where:  { id: userId },
        select: { name: true, totalXP: true, avatarColour: true },
      }),

      // Active habits with today's completions and streak
      prisma.habit.findMany({
        where:   { userId, isActive: true },
        orderBy: { createdAt: "asc" },
        select: {
          id: true, name: true, category: true, frequency: true,
          completions: { where: { completedOn: today }, select: { id: true } },
          streak:      { select: { currentStreak: true } },
        },
      }),

      // All distinct completion dates for streak calculation
      prisma.habitCompletion.findMany({
        where:    { userId },
        select:   { completedOn: true },
        orderBy:  { completedOn: "desc" },
        distinct: ["completedOn"],
      }),

      // Last 7 days grouped counts
      prisma.habitCompletion.groupBy({
        by:      ["completedOn"],
        where:   { userId, completedOn: { gte: new Date(today.getTime() - 6 * msPerDay) } },
        _count:  { id: true },
        orderBy: { completedOn: "asc" },
      }),

      // Last 3 achievements
      prisma.userAchievement.findMany({
        where:   { userId },
        orderBy: { earnedAt: "desc" },
        take:    3,
        include: { achievement: { select: { name: true, icon: true, description: true } } },
      }),

      // Top 4 most-mature plants
      prisma.userPlant.findMany({
        where:   { userId },
        include: { plant: { select: { name: true, emoji: true } } },
      }),
    ]);

  if (!user) redirect("/login");

  // ── Derived stats ─────────────────────────────────────────────────────────
  const level          = Math.floor(user.totalXP / 100) + 1;
  const totalHabits    = habits.length;
  const completedToday = habits.filter((h) => h.completions.length > 0).length;
  const pendingToday   = totalHabits - completedToday;
  const completionPct  = totalHabits > 0 ? Math.round((completedToday / totalHabits) * 100) : 0;

  // Current streak (consecutive days with ≥1 habit completed, ending today or yesterday)
  let currentStreak = 0;
  let expected = new Date(today);
  for (const { completedOn } of recentCompletionsRaw) {
    const d = new Date(completedOn);
    d.setUTCHours(0, 0, 0, 0);
    const diff = expected.getTime() - d.getTime();
    if (diff === 0 || diff === msPerDay) {
      currentStreak++;
      expected = new Date(d.getTime() - msPerDay);
    } else break;
  }

  // Weekly chart data — 7 days ending today
  const weeklyData = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today.getTime() - (6 - i) * msPerDay);
    const dateStr = date.toISOString().split("T")[0];
    const found   = weeklyRaw.find(
      (r) => new Date(r.completedOn).toISOString().split("T")[0] === dateStr
    );
    return {
      date:  dateStr,
      label: date.toLocaleDateString("en-US", { weekday: "short" }),
      count: found?._count.id ?? 0,
    };
  });

  // Garden preview — top 4 by stage maturity
  const stageOrder: Record<string, number> = { Mature: 4, Young: 3, Sprout: 2, Seed: 1 };
  const gardenPreview = userPlants
    .sort((a, b) => (stageOrder[b.stage] ?? 0) - (stageOrder[a.stage] ?? 0))
    .slice(0, 4)
    .map((up) => ({ id: up.id, name: up.plant.name, emoji: up.plant.emoji, stage: up.stage }));

  // Today's habits for checklist
  const todayHabits = habits.map((h) => ({
    id:            h.id,
    name:          h.name,
    category:      h.category,
    completedToday: h.completions.length > 0,
    currentStreak: h.streak?.currentStreak ?? 0,
  }));

  const greeting = getGreeting();

  return (
    <div className="max-w-6xl mx-auto space-y-6">

      {/* ── Welcome header ─────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-garden-900">
            {greeting}, {user.name.split(" ")[0]}! 👋
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {completionPct === 100
              ? "🎉 All habits done today — your garden is thriving!"
              : completedToday === 0
              ? "🌱 Ready to start? Check off your first habit!"
              : `You've completed ${completedToday} of ${totalHabits} habits today.`}
          </p>
        </div>
        <Link
          href="/habits/new"
          className="flex items-center gap-2 bg-garden-500 hover:bg-garden-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors shadow-sm shadow-garden-200"
        >
          <Plus size={16} /> New Habit
        </Link>
      </div>

      {/* ── Stat cards ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Total Habits"   value={totalHabits}    icon="📋" colour="blue"   />
        <StatCard label="Done Today"     value={completedToday} icon="✅" colour="green"  />
        <StatCard label="Pending"        value={pendingToday}   icon="⏳" colour="yellow" />
        <StatCard label="Completion"     value={completionPct}  icon="🎯" colour="orange" suffix="%" />
        <StatCard label="Streak"         value={currentStreak}  icon="🔥" colour="pink"   suffix=" days" />
        <StatCard label="Total XP"       value={user.totalXP}   icon="⭐" colour="purple" />
      </div>

      {/* ── Level bar ──────────────────────────────────────────────────────── */}
      <Card padding="sm">
        <div className="flex items-center gap-4 px-2">
          <div className="bg-garden-100 rounded-xl px-3 py-1.5 text-sm font-bold text-garden-700 flex-shrink-0">
            Level {level}
          </div>
          <div className="flex-1">
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>{user.totalXP} XP</span>
              <span>{(level) * 100} XP to Level {level + 1}</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-garden-400 to-garden-600 rounded-full transition-all duration-700"
                style={{ width: `${user.totalXP % 100}%` }}
              />
            </div>
          </div>
          <span className="text-2xl flex-shrink-0">🌟</span>
        </div>
      </Card>

      {/* ── Main content grid ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Today's checklist — 2 cols */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-garden-900">Today&apos;s Habits</h2>
            <Link href="/habits" className="text-xs text-garden-600 hover:underline font-medium">
              Manage →
            </Link>
          </div>
          <TodayChecklist habits={todayHabits} />
        </Card>

        {/* Right column */}
        <div className="flex flex-col gap-5">
          {/* Garden preview */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-garden-900">My Garden</h2>
              <Link href="/garden" className="text-xs text-garden-600 hover:underline font-medium">
                View →
              </Link>
            </div>
            <GardenPreview plants={gardenPreview} />
          </Card>

          {/* Recent achievements */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-garden-900">Recent Badges</h2>
              <Link href="/achievements" className="text-xs text-garden-600 hover:underline font-medium">
                All →
              </Link>
            </div>
            <RecentAchievements
              achievements={recentAchievements.map((ua) => ({
                id:          ua.id,
                name:        ua.achievement.name,
                icon:        ua.achievement.icon,
                description: ua.achievement.description,
                earnedAt:    ua.earnedAt.toISOString(),
              }))}
            />
          </Card>
        </div>
      </div>

      {/* ── Weekly chart ───────────────────────────────────────────────────── */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-garden-900">This Week</h2>
          <Link href="/progress" className="text-xs text-garden-600 hover:underline font-medium">
            Full report →
          </Link>
        </div>
        <WeeklyChart data={weeklyData} />
      </Card>

    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
