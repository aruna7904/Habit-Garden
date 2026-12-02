import { PrismaClient } from "@prisma/client";
import { computeLevel } from "./xp";

type TxClient = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

export interface AchievementStats {
  totalXP:              number;
  totalCompletionsEver: number;
  maxLongestStreak:     number;
  unlockedPlantCount:   number;
  totalHabits:          number;
  maturePlantCount:     number;
  perfectDay:            boolean;  // 100 % of habits completed today
}

/**
 * Check all achievement conditions against the given stats and
 * grant any that are newly satisfied (exactly once per user).
 *
 * Returns the names of newly earned achievements.
 */
export async function checkAndGrantAchievements(
  tx: TxClient,
  userId: string,
  stats: AchievementStats
): Promise<string[]> {
  const [allAchievements, earned] = await Promise.all([
    tx.achievement.findMany(),
    tx.userAchievement.findMany({
      where:  { userId },
      select: { achievementId: true },
    }),
  ]);

  const earnedIds = new Set(earned.map((e) => e.achievementId));
  const level = computeLevel(stats.totalXP);

  // ── Condition evaluation ────────────────────────────────────────────────────
  const triggers: Record<string, boolean> = {
    "first-seed":     stats.totalCompletionsEver >= 1,
    "green-beginner": stats.totalCompletionsEver >= 5,
    "streak-week":    stats.maxLongestStreak >= 7,
    "garden-lover":   stats.unlockedPlantCount >= 5,
    "streak-month":   stats.maxLongestStreak >= 30,
    "century-xp":     stats.totalXP >= 100,
    "level-5":        level >= 5,
    "all-daily":      stats.perfectDay,
    "habit-10":       stats.totalHabits >= 10,
    "mature-plant":   stats.maturePlantCount >= 1,
  };

  const newlyEarned: string[] = [];

  for (const ach of allAchievements) {
    // Skip if already earned or condition not met
    if (earnedIds.has(ach.id)) continue;
    if (!triggers[ach.slug])  continue;

    try {
      await tx.userAchievement.create({
        data: { userId, achievementId: ach.id },
      });
      newlyEarned.push(ach.name);
    } catch {
      // Unique constraint race — treat as already earned
    }
  }

  return newlyEarned;
}

/**
 * Gather all the stats needed for achievement checks in one pass.
 */
export async function gatherAchievementStats(
  tx: TxClient,
  userId: string,
  perfectDay = false
): Promise<AchievementStats> {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const [
    user,
    totalCompletionsEver,
    maxLongestStreakAgg,
    unlockedPlantCount,
    totalHabits,
    maturePlantCount,
  ] = await Promise.all([
    tx.user.findUnique({ where: { id: userId }, select: { totalXP: true } }),
    tx.habitCompletion.count({ where: { userId } }),
    tx.userStreak.aggregate({
      where: { userId },
      _max:  { longestStreak: true },
    }),
    tx.userPlant.count({ where: { userId } }),
    tx.habit.count({ where: { userId, isActive: true } }),
    tx.userPlant.count({ where: { userId, stage: "Mature" } }),
  ]);

  return {
    totalXP:              user?.totalXP ?? 0,
    totalCompletionsEver,
    maxLongestStreak:     maxLongestStreakAgg._max.longestStreak ?? 0,
    unlockedPlantCount,
    totalHabits,
    maturePlantCount,
    perfectDay,
  };
}
