import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUserFromRequest } from "@/lib/auth";
import { ok, unauthorized, serverError } from "@/lib/api";

/**
 * GET /api/stats/weekly
 * Last 7 days of completion counts, per-day breakdown, and totals.
 */
export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const userId = authUser.sub;
    const MS_PER_DAY = 86_400_000;

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const weekAgo = new Date(today.getTime() - 6 * MS_PER_DAY);

    const [totalHabits, weeklyRaw] = await Promise.all([
      prisma.habit.count({ where: { userId, isActive: true } }),
      prisma.habitCompletion.findMany({
        where: { userId, completedOn: { gte: weekAgo } },
        select: { completedOn: true, habitId: true },
        orderBy: { completedOn: "asc" },
      }),
    ]);

    // Build the 7-day series
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(weekAgo.getTime() + i * MS_PER_DAY);
      date.setUTCHours(0, 0, 0, 0);
      const dateStr = date.toISOString().split("T")[0];
      const dayCompletions = weeklyRaw.filter(
        (c) => new Date(c.completedOn).toISOString().split("T")[0] === dateStr
      );
      return {
        date:    dateStr,
        label:   date.toLocaleDateString("en-US", { weekday: "short" }),
        count:   dayCompletions.length,
        // 100 % day: every active habit completed (needs at least 1 habit)
        perfect: totalHabits > 0 && dayCompletions.length >= totalHabits,
      };
    });

    const totalCompletions = weeklyRaw.length;
    const bestDay          = days.reduce((a, b) => (b.count > a.count ? b : a), days[0]);
    const perfectDays      = days.filter((d) => d.perfect).length;

    return ok({
      weekly: {
        days,
        totalCompletions,
        dailyAverage:   +(totalCompletions / 7).toFixed(1),
        bestDay:        { label: bestDay.label, count: bestDay.count },
        perfectDays,
        activeDays:    days.filter((d) => d.count > 0).length,
      },
    });
  } catch (err) {
    console.error("[GET /api/stats/weekly]", err);
    return serverError();
  }
}
