import { PrismaClient, GrowthStage } from "@prisma/client";

type TxClient = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

/**
 * Compute the growth stage for a plant given the user's total XP.
 *
 * Stage milestones are relative to the plant's unlock threshold:
 *   Seed   — unlocked (xp >= threshold)
 *   Sprout — threshold + 50
 *   Young  — threshold + 150
 *   Mature — threshold + 350
 */
export function computeStage(
  totalXP: number,
  xpThreshold: number
): GrowthStage {
  const delta = totalXP - xpThreshold;
  if (delta >= 350) return "Mature";
  if (delta >= 150) return "Young";
  if (delta >= 50)  return "Sprout";
  return "Seed";
}

/**
 * Sync the user's garden against their current total XP:
 *  - unlock any plant whose threshold has been reached
 *  - advance (or regress) stages to match the XP milestones
 *
 * Called after every XP change. Idempotent — safe to run repeatedly.
 * Returns the number of plants newly unlocked.
 */
export async function syncGarden(
  tx: TxClient,
  userId: string,
  totalXP: number
): Promise<number> {
  const plants = await tx.plant.findMany({
    orderBy: { xpThreshold: "asc" },
    select:  { id: true, xpThreshold: true },
  });

  let newlyUnlocked = 0;

  for (const plant of plants) {
    if (totalXP < plant.xpThreshold) {
      // XP fell below the threshold (undo scenario) — remove any stale record
      await tx.userPlant.deleteMany({
        where: { userId, plantId: plant.id },
      });
      continue;
    }

    const stage = computeStage(totalXP, plant.xpThreshold);

    const existing = await tx.userPlant.findUnique({
      where:  { userId_plantId: { userId, plantId: plant.id } },
      select: { stage: true },
    });

    if (!existing) newlyUnlocked++;

    await tx.userPlant.upsert({
      where:  { userId_plantId: { userId, plantId: plant.id } },
      create: { userId, plantId: plant.id, stage },
      update: { stage },
    });
  }

  return newlyUnlocked;
}

/**
 * Garden summary for the current user.
 */
export async function getGardenSummary(tx: TxClient, userId: string) {
  const [user, allPlants, userPlants] = await Promise.all([
    tx.user.findUnique({ where: { id: userId }, select: { totalXP: true } }),
    tx.plant.findMany({ orderBy: { sortOrder: "asc" } }),
    tx.userPlant.findMany({
      where:  { userId },
      include: { plant: true },
    }),
  ]);

  const totalXP = user?.totalXP ?? 0;
  const userPlantByPlantId = new Map(
    userPlants.map((up) => [up.plantId, up])
  );

  const plants = allPlants.map((plant) => {
    const up     = userPlantByPlantId.get(plant.id);
    const locked = totalXP < plant.xpThreshold;
    const stage  = locked ? null : computeStage(totalXP, plant.xpThreshold);

    // Progress toward the next stage (0–100 %)
    let nextStageAt: number | null = null;
    let progressPct = 0;
    if (!locked) {
      const delta = totalXP - plant.xpThreshold;
      if (delta < 50)       { nextStageAt = plant.xpThreshold + 50;  progressPct = (delta / 50)  * 100; }
      else if (delta < 150) { nextStageAt = plant.xpThreshold + 150; progressPct = ((delta - 50) / 100) * 100; }
      else if (delta < 350) { nextStageAt = plant.xpThreshold + 350; progressPct = ((delta - 150) / 200) * 100; }
      else                  { nextStageAt = null; progressPct = 100; } // Mature
    }

    return {
      id:          plant.id,
      slug:        plant.slug,
      name:        plant.name,
      emoji:       plant.emoji,
      description: plant.description,
      category:    plant.category,
      xpThreshold: plant.xpThreshold,
      locked,
      stage,
      unlockedAt:  up?.unlockedAt ?? null,
      nextStageAt,
      progressPct: Math.round(progressPct),
    };
  });

  const unlockedCount = plants.filter((p) => !p.locked).length;
  const matureCount   = plants.filter((p) => p.stage === "Mature").length;

  return { plants, unlockedCount, matureCount, totalXP };
}
