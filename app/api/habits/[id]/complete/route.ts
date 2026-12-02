import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUserFromRequest } from "@/lib/auth";
import { ok, unauthorized, forbidden, notFound, serverError } from "@/lib/api";
import {
  XP_PER_HABIT,
  DAILY_BONUS_XP,
  computeLevel,
  addXP,
  deductXP,
} from "@/lib/xp";
import { recalculateStreak, saveStreak } from "@/lib/streak";
import { syncGarden } from "@/lib/garden";
import {
  checkAndGrantAchievements,
  gatherAchievementStats,
} from "@/lib/achievements";

// ─── POST /api/habits/[id]/complete ──────────────────────────────────────────

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const { id: habitId } = await params;
    const userId = authUser.sub;

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    // ── Ownership check ────────────────────────────────────────────────────
    const habit = await prisma.habit.findUnique({
      where:  { id: habitId },
      select: { userId: true, isActive: true },
    });
    if (!habit || !habit.isActive) return notFound("Habit not found");
    if (habit.userId !== userId)   return forbidden();

    // ── Idempotency check ──────────────────────────────────────────────────
    const existing = await prisma.habitCompletion.findUnique({
      where: { habitId_completedOn: { habitId, completedOn: today } },
    });

    if (existing) {
      const user = await prisma.user.findUnique({
        where: { id: userId }, select: { totalXP: true },
      });
      return ok({
        xpGained: 0, totalXP: user?.totalXP ?? 0,
        level: computeLevel(user?.totalXP ?? 0),
        newAchievements: [], streakBonus: false,
        dailyBonus: false, currentStreak: 0,
        message: "Already completed today",
      });
    }

    // ── All mutations in a single transaction ──────────────────────────────
    const result = await prisma.$transaction(async (tx) => {
      let xpGained = XP_PER_HABIT;

      // 1. Record completion
      await tx.habitCompletion.create({
        data: { habitId, userId, completedOn: today, xpAwarded: XP_PER_HABIT },
      });

      // 2. Recalculate + save streak
      const streakResult = await recalculateStreak(tx, habitId, userId);
      await saveStreak(tx, userId, habitId, streakResult, today);

      // 3. Streak milestone bonus (uses seeded streak milestone achievements)
      let streakBonus = false;
      const MILESTONES = [7, 14, 30, 60, 100] as const;
      for (const ms of MILESTONES) {
        if (streakResult.currentStreak !== ms) continue;
        const slug = `streak-milestone-${ms}`;
        const ach  = await tx.achievement.findFirst({ where: { slug } });
        if (!ach) continue;
        const claimed = await tx.userAchievement.findFirst({
          where: { userId, achievementId: ach.id },
        });
        if (!claimed) {
          await tx.userAchievement.create({ data: { userId, achievementId: ach.id } });
          xpGained   += 50;
          streakBonus = true;
        }
      }

      // 4. Daily bonus: did we just complete all habits for today?
      const totalActiveHabits   = await tx.habit.count({ where: { userId, isActive: true } });
      const completedTodayCount = await tx.habitCompletion.count({
        where: { userId, completedOn: today },
      });

      let dailyBonus = false;
      const dailyGoalRecord = await tx.dailyGoal.upsert({
        where:  { userId_date: { userId, date: today } },
        create: { userId, date: today, targetCount: totalActiveHabits, completedCount: completedTodayCount },
        update: { completedCount: completedTodayCount },
      });

      if (
        completedTodayCount >= totalActiveHabits &&
        totalActiveHabits > 0 &&
        !dailyGoalRecord.bonusAwarded
      ) {
        await tx.dailyGoal.update({
          where: { userId_date: { userId, date: today } },
          data:  { bonusAwarded: true },
        });
        xpGained  += DAILY_BONUS_XP;
        dailyBonus = true;
      }

      // 5. Apply XP
      const newTotalXP = await addXP(tx, userId, xpGained);

      // 6. Sync garden
      await syncGarden(tx, userId, newTotalXP);

      // 7. Check + grant achievements
      const achStats = await gatherAchievementStats(tx, userId, dailyBonus);
      const newAchievements = await checkAndGrantAchievements(tx, userId, achStats);

      return {
        xpGained,
        totalXP:         newTotalXP,
        level:           computeLevel(newTotalXP),
        newAchievements,
        streakBonus,
        dailyBonus,
        currentStreak:   streakResult.currentStreak,
      };
    });

    return ok(result);
  } catch (err) {
    console.error("[POST /api/habits/[id]/complete]", err);
    return serverError();
  }
}

// ─── DELETE /api/habits/[id]/complete ────────────────────────────────────────

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const { id: habitId } = await params;
    const userId = authUser.sub;

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    // ── Ownership check ────────────────────────────────────────────────────
    const habit = await prisma.habit.findUnique({
      where:  { id: habitId },
      select: { userId: true, isActive: true },
    });
    if (!habit || !habit.isActive) return notFound("Habit not found");
    if (habit.userId !== userId)   return forbidden();

    // ── Was it completed today? ────────────────────────────────────────────
    const completion = await prisma.habitCompletion.findUnique({
      where: { habitId_completedOn: { habitId, completedOn: today } },
    });

    if (!completion) {
      const user = await prisma.user.findUnique({
        where: { id: userId }, select: { totalXP: true },
      });
      return ok({
        xpGained: 0, totalXP: user?.totalXP ?? 0,
        level: computeLevel(user?.totalXP ?? 0),
        message: "Not completed today",
      });
    }

    // ── Undo in a transaction ──────────────────────────────────────────────
    const result = await prisma.$transaction(async (tx) => {
      // 1. Remove completion
      await tx.habitCompletion.delete({
        where: { habitId_completedOn: { habitId, completedOn: today } },
      });

      // 2. Deduct base XP
      let totalDeducted = XP_PER_HABIT;

      // 3. Reverse daily bonus if it was awarded today
      let dailyBonusReversed = false;
      const dailyGoal = await tx.dailyGoal.findUnique({
        where: { userId_date: { userId, date: today } },
      });
      if (dailyGoal?.bonusAwarded) {
        totalDeducted      += DAILY_BONUS_XP;
        dailyBonusReversed  = true;
        await tx.dailyGoal.update({
          where: { userId_date: { userId, date: today } },
          data:  { bonusAwarded: false, completedCount: { decrement: 1 } },
        });
      }

      // 4. Apply XP deduction (floor 0)
      const newTotalXP = await deductXP(tx, userId, totalDeducted);

      // 5. Recalculate + save streak
      const streakResult = await recalculateStreak(tx, habitId, userId);
      await saveStreak(tx, userId, habitId, streakResult);

      // 6. Re-sync garden with reduced XP
      await syncGarden(tx, userId, newTotalXP);

      return {
        xpGained:           -totalDeducted,
        totalXP:            newTotalXP,
        level:              computeLevel(newTotalXP),
        dailyBonusReversed,
        currentStreak:      streakResult.currentStreak,
      };
    });

    return ok(result);
  } catch (err) {
    console.error("[DELETE /api/habits/[id]/complete]", err);
    return serverError();
  }
}
