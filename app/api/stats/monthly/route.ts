import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUserFromRequest } from "@/lib/auth";
import { ok, unauthorized, serverError } from "@/lib/api";

/**
 * GET /api/stats/monthly
 * Last 30 days of completion counts (for the heatmap), plus monthly
 * aggregates and per-category distribution.
 */
export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const userId = authUser.sub;
    const MS_PER_DAY = 86_400_000;

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const monthAgo = new Date(today.getTime() - 29 * MS_PER_DAY);

    const [totalHabits, monthlyRaw, categoryRaw] = await Promise.all([
      prisma.habit.count({ where: { userId, isActive: true } }),

      prisma.habitCompletion.findMany({
        where: { userId, completedOn: { gte: monthAgo } },
        select: { completedOn: true, habitId: true },
      }),

      // Completions joined to habits for category distribution
      prisma.habitCompletion.findMany({
        where: { userId, completedOn: { gte: monthAgo } },
        select: {
          habit: { select: { category: true } },
        },
      }),
    ]);

    // ── 30-day series ─────────────────────────────────────────────────────
    const days = Array.from({ length: 30 }, (_, i) => {
      const date = new Date(monthAgo.getTime() + i * MS_PER_DAY);
      date.setUTCHours(0, 0, 0, 0);
      const dateStr = date.toISOString().split("T")[0];
      const count   = monthlyRaw.filter(
        (c) => new Date(c.completedOn).toISOString().split("T")[0] === dateStr
      ).length;
      return {
        date,
        dateStr,
        count,
        perfect: totalHabits > 0 && count >= totalHabits,
      };
    });

    const totalCompletions = monthlyRaw.length;
    const activeDays        = days.filter((d) => d.count > 0).length;
    const perfectDays       = days.filter((d) => d.perfect).length;

    // Longest active streak within the window
    let longestRun = 0, run = 0;
    for (const d of days) {
      if (d.count > 0) { run++; longestRun = Math.max(longestRun, run); }
      else run = 0;
    }

    // ── Category distribution ─────────────────────────────────────────────
    const categoryCounts: Record<string, number> = {};
    for (const c of categoryRaw) {
      const cat = c.habit?.category ?? "Other";
      categoryCounts[cat] = (categoryCounts[cat] ?? 0) + 1;
    }

    return ok({
      monthly: {
        days: days.map((d) => ({
          date:    d.dateStr,
          count:   d.count,
          perfect: d.perfect,
        })),
        totalCompletions,
        activeDays,
        perfectDays,
        longestActiveRun:   longestRun,
        dailyAverage:       +(totalCompletions / 30).toFixed(1),
        maxDayCount:        Math.max(...days.map((d) => d.count), 0),
        categoryDistribution: categoryCounts,
      },
    });
  } catch (err) {
    console.error("[GET /api/stats/monthly]", err);
    return serverError();
  }
}
