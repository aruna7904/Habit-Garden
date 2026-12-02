import { PrismaClient } from "@prisma/client";

type TxClient = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

const MS_PER_DAY = 86_400_000;

export interface StreakResult {
  currentStreak: number;
  longestStreak: number;
}

/**
 * Recalculate current and longest streak for a single habit
 * based on its full completion history.
 *
 * currentStreak — consecutive days with completions, ending today or yesterday.
 *                 If the most recent completion is older than yesterday, it's 0.
 * longestStreak  — the maximum run of consecutive completion days ever recorded.
 */
export async function recalculateStreak(
  tx: TxClient,
  habitId: string,
  userId: string
): Promise<StreakResult> {
  const completions = await tx.habitCompletion.findMany({
    where:   { habitId, userId },
    orderBy: { completedOn: "desc" },
    select:  { completedOn: true },
  });

  if (completions.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  // Normalise to UTC midnight date numbers, deduplicated
  const daySet = new Set(
    completions.map((c) => new Date(c.completedOn).setUTCHours(0, 0, 0, 0))
  );
  const days = [...daySet].sort((a, b) => b - a); // descending

  // ── Longest streak: scan the full history ──────────────────────────────────
  let longest = 1;
  let run     = 1;
  for (let i = 1; i < days.length; i++) {
    if (days[i - 1] - days[i] === MS_PER_DAY) {
      run++;
      longest = Math.max(longest, run);
    } else {
      run = 1;
    }
  }

  // ── Current streak: ends today or yesterday ────────────────────────────────
  const today     = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const todayMs   = today.getTime();

  let current = 0;
  let expected: number;

  if (days[0] === todayMs) {
    // Most recent completion is today
    current   = 1;
    expected  = todayMs - MS_PER_DAY;
  } else if (days[0] === todayMs - MS_PER_DAY) {
    // Most recent completion is yesterday — streak still alive
    current   = 1;
    expected  = todayMs - 2 * MS_PER_DAY;
  } else {
    // Streak is broken
    return { currentStreak: 0, longestStreak: longest };
  }

  for (let i = 1; i < days.length; i++) {
    if (days[i] === expected) {
      current++;
      expected -= MS_PER_DAY;
    } else break;
  }

  return { currentStreak: current, longestStreak: Math.max(longest, current) };
}

/**
 * Recalculate the user's overall streak — consecutive days with
 * at least one habit completed, ending today or yesterday.
 */
export async function recalculateUserStreak(
  tx: TxClient,
  userId: string
): Promise<number> {
  const recent = await tx.habitCompletion.findMany({
    where:   { userId },
    select:  { completedOn: true },
    distinct: ["completedOn"],
    orderBy: { completedOn: "desc" },
  });

  if (recent.length === 0) return 0;

  const daySet = new Set(
    recent.map((r) => new Date(r.completedOn).setUTCHours(0, 0, 0, 0))
  );
  const days = [...daySet].sort((a, b) => b - a);

  const today   = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const todayMs = today.getTime();

  let streak: number;
  let expected: number;

  if (days[0] === todayMs) {
    streak   = 1;
    expected = todayMs - MS_PER_DAY;
  } else if (days[0] === todayMs - MS_PER_DAY) {
    streak   = 1;
    expected = todayMs - 2 * MS_PER_DAY;
  } else {
    return 0;
  }

  for (let i = 1; i < days.length; i++) {
    if (days[i] === expected) {
      streak++;
      expected -= MS_PER_DAY;
    } else break;
  }

  return streak;
}

/**
 * Persist a recalculated streak to the UserStreak record.
 */
export async function saveStreak(
  tx: TxClient,
  userId: string,
  habitId: string,
  result: StreakResult,
  lastStreakDate?: Date
): Promise<void> {
  await tx.userStreak.upsert({
    where:  { habitId },
    create: {
      userId,
      habitId,
      currentStreak: result.currentStreak,
      longestStreak: result.longestStreak,
      ...(lastStreakDate && { lastStreakDate }),
    },
    update: {
      currentStreak: result.currentStreak,
      longestStreak: result.longestStreak,
      ...(lastStreakDate && { lastStreakDate }),
    },
  });
}
