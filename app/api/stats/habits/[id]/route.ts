import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUserFromRequest } from "@/lib/auth";
import { ok, unauthorized, forbidden, notFound, serverError } from "@/lib/api";

/**
 * GET /api/stats/habits/[id]
 * Full statistics for a single habit: total completions, current/longest
 * streak, first/last completion dates, and completions grouped by month.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const { id: habitId } = await params;
    const userId = authUser.sub;

    // ── Ownership check ───────────────────────────────────────────────────
    const habit = await prisma.habit.findUnique({
      where:  { id: habitId },
      select: { userId: true, isActive: true, name: true, category: true, createdAt: true },
    });
    if (!habit || !habit.isActive) return notFound("Habit not found");
    if (habit.userId !== userId)  return forbidden();

    const [totalCompletions, firstCompletion, lastCompletion, monthlyRaw, streak] =
      await Promise.all([
        prisma.habitCompletion.count({ where: { habitId, userId } }),

        prisma.habitCompletion.findFirst({
          where:  { habitId, userId },
          orderBy: { completedOn: "asc" },
          select: { completedOn: true },
        }),

        prisma.habitCompletion.findFirst({
          where:  { habitId, userId },
          orderBy: { completedOn: "desc" },
          select: { completedOn: true },
        }),

        prisma.habitCompletion.groupBy({
          by:     ["completedOn"],
          where:  { habitId, userId },
          _count: { id: true },
          orderBy: { completedOn: "asc" },
        }),

        prisma.userStreak.findUnique({ where: { habitId } }),
      ]);

    // ── Group into calendar months ────────────────────────────────────────
    const byMonth: Record<string, number> = {};
    for (const rec of monthlyRaw) {
      const d     = new Date(rec.completedOn);
      const key   = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      byMonth[key] = (byMonth[key] ?? 0) + rec._count.id;
    }

    return ok({
      habitStats: {
        habitId:     habitId,
        name:        habit.name,
        category:    habit.category,
        createdAt:   habit.createdAt,
        totalCompletions,
        currentStreak: streak?.currentStreak ?? 0,
        longestStreak: streak?.longestStreak ?? 0,
        firstCompletedDate: firstCompletion?.completedOn ?? null,
        lastCompletedDate:  lastCompletion?.completedOn  ?? null,
        completionsByMonth: byMonth,
      },
    });
  } catch (err) {
    console.error("[GET /api/stats/habits/[id]]", err);
    return serverError();
  }
}
