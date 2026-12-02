import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUserFromRequest } from "@/lib/auth";
import { syncGarden, getGardenSummary } from "@/lib/garden";
import { computeLevel } from "@/lib/xp";
import { ok, unauthorized, serverError } from "@/lib/api";

/**
 * POST /api/garden/sync
 * Recalculates plant unlock/stage state from the user's current XP
 * and returns the updated garden. Idempotent — safe to call any time
 * (e.g. on page load, or to self-heal after any data discrepancy).
 */
export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const userId = authUser.sub;

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where:  { id: userId },
        select: { totalXP: true },
      });
      if (!user) return null;

      const newlyUnlocked = await syncGarden(tx, userId, user.totalXP);
      const summary       = await getGardenSummary(tx, userId);

      return { newlyUnlocked, summary };
    });

    if (!result) return unauthorized("User not found");

    return ok({
      newlyUnlocked: result.newlyUnlocked,
      garden: {
        plants:        result.summary.plants,
        unlockedCount: result.summary.unlockedCount,
        matureCount:   result.summary.matureCount,
        totalXP:       result.summary.totalXP,
        level:         computeLevel(result.summary.totalXP),
      },
    });
  } catch (err) {
    console.error("[POST /api/garden/sync]", err);
    return serverError();
  }
}
