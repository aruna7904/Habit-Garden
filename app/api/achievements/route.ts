import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUserFromRequest } from "@/lib/auth";
import { ok, unauthorized, serverError } from "@/lib/api";

/**
 * GET /api/achievements
 * Returns all achievements with earned status and earnedAt date.
 * Milestone-bonus markers (slug prefix "streak-milestone-") are excluded
 * from the public list — they are internal one-time-claim flags only.
 */
export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const userId = authUser.sub;

    const [allAchievements, earnedRecords] = await Promise.all([
      prisma.achievement.findMany({
        where:   { slug: { not: { startsWith: "streak-milestone-" } } },
        orderBy: { slug: "asc" },
      }),
      prisma.userAchievement.findMany({
        where:  { userId },
        select: { achievementId: true, earnedAt: true },
      }),
    ]);

    const earnedMap = new Map(
      earnedRecords.map((r) => [r.achievementId, r.earnedAt])
    );

    const achievements = allAchievements.map((ach) => {
      const earnedAt = earnedMap.get(ach.id) ?? null;
      return {
        id:          ach.id,
        slug:        ach.slug,
        name:        ach.name,
        description: ach.description,
        icon:        ach.icon,
        condition:   ach.condition,
        earned:      earnedAt !== null,
        earnedAt:    earnedAt,
      };
    });

    const earnedCount  = achievements.filter((a) => a.earned).length;
    const totalCount   = achievements.length;

    return ok({ achievements, earnedCount, totalCount });
  } catch (err) {
    console.error("[GET /api/achievements]", err);
    return serverError();
  }
}
