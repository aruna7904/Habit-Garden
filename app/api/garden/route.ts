import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUserFromRequest } from "@/lib/auth";
import { getGardenSummary } from "@/lib/garden";
import { computeLevel } from "@/lib/xp";
import { ok, unauthorized, serverError } from "@/lib/api";

/**
 * GET /api/garden
 * Returns all 20 plants with lock status, growth stage, XP thresholds,
 * and progress toward the next stage, plus garden-level summary stats.
 */
export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const userId = authUser.sub;

    const summary = await prisma.$transaction((tx) =>
      getGardenSummary(tx, userId)
    );

    return ok({
      garden: {
        plants:         summary.plants,
        unlockedCount:  summary.unlockedCount,
        matureCount:    summary.matureCount,
        totalXP:        summary.totalXP,
        level:          computeLevel(summary.totalXP),
      },
    });
  } catch (err) {
    console.error("[GET /api/garden]", err);
    return serverError();
  }
}
