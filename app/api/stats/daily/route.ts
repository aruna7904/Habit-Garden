import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUserFromRequest } from "@/lib/auth";
import { ok, unauthorized, serverError } from "@/lib/api";

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const userId = authUser.sub;

    // Today as a plain date string (YYYY-MM-DD) in UTC
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    // ── Fetch user ─────────────────────────────────────────────────────────
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { totalXP: true, name: true, avatarColour: true },
    });
    if (!user) return unauthorized();

    // ── Active habits ──────────────────────────────────────────────────────
    const habits = await prisma.habit.findMany({
      where: { userId, isActive: true },
      orderBy: { createdAt: "asc" },
      select: {
        id:          true,
        name:        true,
        category:    true,
        frequency:   true,
        completions: {
          where: { completedOn: today },
          select: { id: true },
        },
        streak: {
          select: { currentStreak: true, longestStreak: true },
        },
      },
    });

    const totalHabits     = habits.length;
    const completedToday  = habits.filter((h) => h.completions.length > 0).length;
    const pendingToday    = totalHabits - completedToday;
    const completionPct   = totalHabits > 0 ? Math.round((completedToday / totalHabits) * 100) : 0;

    // ── Current streak (days with ≥1 completion, ending today or yesterday) ─
    const recentCompletions = await prisma.habitCompletion.findMany({
      where:   { userId },
      select:  { completedOn: true },
      orderBy: { completedOn: "desc" },
      distinct: ["completedOn"],
    });

    let currentStreak = 0;
    const msPerDay    = 86_400_000;
    let expected      = new Date(today);

    for (const { completedOn } of recentCompletions) {
      const d = new Date(completedOn);
      d.setUTCHours(0, 0, 0, 0);
      const diff = expected.getTime() - d.getTime();
      if (diff === 0 || diff === msPerDay) {
        currentStreak++;
        expected = new Date(d.getTime() - msPerDay);
      } else {
        break;
      }
    }

    // ── Level ──────────────────────────────────────────────────────────────
    const level = Math.floor(user.totalXP / 100) + 1;

    // ── Today's habit list (for checklist) ────────────────────────────────
    const todayHabits = habits.map((h) => ({
      id:            h.id,
      name:          h.name,
      category:      h.category,
      frequency:     h.frequency,
      completedToday: h.completions.length > 0,
      currentStreak: h.streak?.currentStreak ?? 0,
    }));

    // ── Last 7 days completion counts (for weekly chart) ──────────────────
    const sevenDaysAgo = new Date(today.getTime() - 6 * msPerDay);

    const weeklyRaw = await prisma.habitCompletion.groupBy({
      by:    ["completedOn"],
      where: { userId, completedOn: { gte: sevenDaysAgo } },
      _count: { id: true },
      orderBy: { completedOn: "asc" },
    });

    const weeklyData = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(sevenDaysAgo.getTime() + i * msPerDay);
      date.setUTCHours(0, 0, 0, 0);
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

    // ── Recent achievements (last 3) ──────────────────────────────────────
    const recentAchievements = await prisma.userAchievement.findMany({
      where:   { userId },
      orderBy: { earnedAt: "desc" },
      take:    3,
      include: { achievement: { select: { name: true, icon: true, description: true } } },
    });

    // ── Garden preview (top 4 most-mature unlocked plants) ────────────────
    const stageOrder = { Mature: 4, Young: 3, Sprout: 2, Seed: 1 };
    const userPlants = await prisma.userPlant.findMany({
      where:   { userId },
      include: { plant: { select: { name: true, emoji: true, category: true } } },
    });

    const gardenPreview = userPlants
      .sort((a, b) => (stageOrder[b.stage] ?? 0) - (stageOrder[a.stage] ?? 0))
      .slice(0, 4)
      .map((up) => ({
        id:    up.id,
        name:  up.plant.name,
        emoji: up.plant.emoji,
        stage: up.stage,
      }));

    return ok({
      user: { name: user.name, totalXP: user.totalXP, level, avatarColour: user.avatarColour },
      stats: { totalHabits, completedToday, pendingToday, completionPct, currentStreak },
      todayHabits,
      weeklyData,
      recentAchievements: recentAchievements.map((ua) => ({
        id:          ua.id,
        name:        ua.achievement.name,
        icon:        ua.achievement.icon,
        description: ua.achievement.description,
        earnedAt:    ua.earnedAt,
      })),
      gardenPreview,
    });
  } catch (err) {
    console.error("[GET /api/stats/daily]", err);
    return serverError();
  }
}
