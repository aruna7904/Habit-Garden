import { redirect } from "next/navigation";
import { getAuthUserFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeLevel } from "@/lib/xp";
import { recalculateUserStreak } from "@/lib/streak";
import Card from "@/components/ui/Card";
import StatCard from "@/components/dashboard/StatCard";
import WeeklyBarChart from "@/components/progress/WeeklyBarChart";
import MonthlyHeatmap from "@/components/progress/MonthlyHeatmap";
import HabitStatsTable from "@/components/progress/HabitStatsTable";

export const dynamic = "force-dynamic";

const MS_PER_DAY = 86_400_000;

function utcDateStr(d: Date) {
  return d.toISOString().split("T")[0];
}

export default async function ProgressPage() {
  const authUser = await getAuthUserFromCookies();
  if (!authUser) redirect("/login");

  const userId   = authUser.sub;
  const today    = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const weekAgo  = new Date(today.getTime() - 6  * MS_PER_DAY);
  const monthAgo = new Date(today.getTime() - 29 * MS_PER_DAY);

  // ── Parallel data fetch ───────────────────────────────────────────────────
  const [user, totalHabits, weeklyRaw, monthlyRaw, habitsWithStreaks] =
    await Promise.all([
      prisma.user.findUnique({
        where:  { id: userId },
        select: { totalXP: true, name: true },
      }),
      prisma.habit.count({ where: { userId, isActive: true } }),

      prisma.habitCompletion.findMany({
        where: { userId, completedOn: { gte: weekAgo } },
        select: { completedOn: true },
      }),

      prisma.habitCompletion.findMany({
        where: { userId, completedOn: { gte: monthAgo } },
        select: { completedOn: true },
      }),

      prisma.habit.findMany({
        where:   { userId, isActive: true },
        orderBy: { createdAt: "asc" },
        select: {
          id:       true,
          name:     true,
          category: true,
          completions: { where: { completedOn: today }, select: { id: true } },
          streak:     { select: { currentStreak: true, longestStreak: true } },
          _count:     { select: { completions: true } },
        },
      }),
    ]);

  if (!user) redirect("/login");

  const level = computeLevel(user.totalXP);

  // ── Overall user streak ───────────────────────────────────────────────────
  const userStreak = await prisma.$transaction((tx) => recalculateUserStreak(tx, userId));

  // ── Weekly series ──────────────────────────────────────────────────────────
  const weeklyDays = Array.from({ length: 7 }, (_, i) => {
    const date   = new Date(weekAgo.getTime() + i * MS_PER_DAY);
    const dateStr = utcDateStr(date);
    const count  = weeklyRaw.filter(
      (c) => utcDateStr(new Date(c.completedOn)) === dateStr
    ).length;
    return {
      date:    dateStr,
      label:   date.toLocaleDateString("en-US", { weekday: "short" }),
      count,
      perfect: totalHabits > 0 && count >= totalHabits,
    };
  });

  const weeklyTotal    = weeklyRaw.length;
  const weeklyBest     = weeklyDays.reduce((a, b) => (b.count > a.count ? b : a), weeklyDays[0]);
  const weeklyActive   = weeklyDays.filter((d) => d.count > 0).length;
  const weeklyPerfect = weeklyDays.filter((d) => d.perfect).length;

  // ── Monthly series ────────────────────────────────────────────────────────
  const monthlyDays = Array.from({ length: 30 }, (_, i) => {
    const date    = new Date(monthAgo.getTime() + i * MS_PER_DAY);
    const dateStr = utcDateStr(date);
    const count   = monthlyRaw.filter(
      (c) => utcDateStr(new Date(c.completedOn)) === dateStr
    ).length;
    return { date: dateStr, count, perfect: totalHabits > 0 && count >= totalHabits };
  });

  const monthlyTotal   = monthlyRaw.length;
  const monthlyActive  = monthlyDays.filter((d) => d.count > 0).length;
  const monthlyPerfect = monthlyDays.filter((d) => d.perfect).length;
  const monthlyMax      = Math.max(...monthlyDays.map((d) => d.count), 0);

  let longestRun = 0, run = 0;
  for (const d of monthlyDays) {
    if (d.count > 0) { run++; longestRun = Math.max(longestRun, run); }
    else run = 0;
  }

  // ── Habit stats rows ───────────────────────────────────────────────────────
  const habitStats = habitsWithStreaks.map((h) => ({
    id:               h.id,
    name:             h.name,
    category:         h.category,
    totalCompletions: h._count.completions,
    currentStreak:    h.streak?.currentStreak ?? 0,
    longestStreak:    h.streak?.longestStreak ?? 0,
    completedToday:   h.completions.length > 0,
  }));

  const bestHabitStreak = Math.max(...habitStats.map((h) => h.longestStreak), 0);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-garden-900">Progress & Statistics 📊</h1>
        <p className="text-gray-500 text-sm mt-1">
          Your consistency journey — every completion, every streak, every perfect day.
        </p>
      </div>

      {/* ── Top stat cards ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Total XP"          value={user.totalXP}        icon="⭐" colour="purple" />
        <StatCard label="Level"             value={level}               icon="🌟" colour="yellow" />
        <StatCard label="Current Streak"    value={userStreak}          icon="🔥" colour="pink"  suffix=" d" />
        <StatCard label="Best Habit Streak" value={bestHabitStreak}     icon="🏆" colour="orange" suffix=" d" />
        <StatCard label="This Week"         value={weeklyTotal}         icon="📅" colour="blue"   />
        <StatCard label="This Month"         value={monthlyTotal}        icon="🗓️" colour="green"  />
      </div>

      {/* ── Weekly bar chart ────────────────────────────────────────────── */}
      <Card>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-garden-900">This Week</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {weeklyActive} active days · {weeklyPerfect} perfect days
            </p>
          </div>
        </div>
        <WeeklyBarChart
          days={weeklyDays}
          bestDay={{ label: weeklyBest.label, count: weeklyBest.count }}
          dailyAverage={+(weeklyTotal / 7).toFixed(1)}
          totalCompletions={weeklyTotal}
        />
      </Card>

      {/* ── Monthly heatmap ────────────────────────────────────────────── */}
      <Card>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-garden-900">Last 30 Days</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {monthlyActive} active · {monthlyPerfect} perfect · longest run {longestRun} days
            </p>
          </div>
        </div>
        <MonthlyHeatmap
          days={monthlyDays}
          maxCount={monthlyMax}
          activeDays={monthlyActive}
          perfectDays={monthlyPerfect}
        />
      </Card>

      {/* ── Per-habit stats table ────────────────────────────────────────── */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-garden-900">Habit Breakdown</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Click column headers to sort
            </p>
          </div>
        </div>
        <HabitStatsTable habits={habitStats} />
      </Card>
    </div>
  );
}
