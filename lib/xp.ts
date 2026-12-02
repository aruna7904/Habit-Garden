import { PrismaClient } from "@prisma/client";

export const XP_PER_HABIT   = 10;
export const DAILY_BONUS_XP = 20;
export const STREAK_BONUS_XP = 50;
export const STREAK_MILESTONES = [7, 14, 30, 60, 100] as const;
export type StreakMilestone = (typeof STREAK_MILESTONES)[number];

/** Level from total XP — floor(xp / 100) + 1 */
export function computeLevel(totalXP: number): number {
  return Math.floor(totalXP / 100) + 1;
}

/** XP needed to reach the next level */
export function xpToNextLevel(totalXP: number): number {
  return 100 - (totalXP % 100);
}

type TxClient = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

/**
 * Add XP to a user and return the updated totalXP.
 * Runs inside an existing Prisma transaction.
 */
export async function addXP(
  tx: TxClient,
  userId: string,
  amount: number
): Promise<number> {
  const user = await tx.user.update({
    where: { id: userId },
    data:  { totalXP: { increment: amount } },
    select: { totalXP: true },
  });
  return user.totalXP;
}

/**
 * Deduct XP from a user (floor at 0) and return the updated totalXP.
 * Runs inside an existing Prisma transaction.
 */
export async function deductXP(
  tx: TxClient,
  userId: string,
  amount: number
): Promise<number> {
  const user = await tx.user.findUnique({
    where:  { id: userId },
    select: { totalXP: true },
  });
  const current  = user?.totalXP ?? 0;
  const newTotal = Math.max(0, current - amount);
  await tx.user.update({
    where: { id: userId },
    data:  { totalXP: newTotal },
  });
  return newTotal;
}

/**
 * Check whether a streak milestone bonus should be awarded.
 * Returns the XP bonus amount (0 if no new milestone).
 * Stores milestone bonuses as UserAchievement records with synthetic slugs.
 */
export async function checkStreakMilestoneBonus(
  tx: TxClient,
  userId: string,
  currentStreak: number
): Promise<number> {
  let bonusXP = 0;

  for (const milestone of STREAK_MILESTONES) {
    if (currentStreak !== milestone) continue;

    // Use a DailyGoal-independent flag: synthetic achievement slug
    const slug = `streak-milestone-${milestone}`;
    const ach  = await tx.achievement.findFirst({ where: { slug } });
    if (!ach) continue; // only exists in DB if seeded (optional milestone achievements)

    const existing = await tx.userAchievement.findFirst({
      where: { userId, achievementId: ach.id },
    });
    if (existing) continue; // already claimed

    await tx.userAchievement.create({ data: { userId, achievementId: ach.id } });
    bonusXP += STREAK_BONUS_XP;
  }

  return bonusXP;
}
