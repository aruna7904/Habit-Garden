import { redirect } from "next/navigation";
import { getAuthUserFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGardenSummary } from "@/lib/garden";
import { computeLevel } from "@/lib/xp";
import Card from "@/components/ui/Card";
import GardenScene from "@/components/garden/GardenScene";
import GardenGrid  from "@/components/garden/GardenGrid";

export const dynamic = "force-dynamic";

function getMotivation(totalXP: number): string {
  if (totalXP === 0)   return "Every garden starts with a single seed. Complete your first habit and watch it sprout! 🌱";
  if (totalXP < 50)    return "You've planted your first seed! A little XP and it'll sprout soon. 💧";
  if (totalXP < 100)   return "Your sprout is reaching for the sun. Keep the streak alive! ☀️";
  if (totalXP < 250)   return "New plants are joining your garden. Momentum is everything! 🌿";
  if (totalXP < 500)   return "Your garden is coming alive! Flowers are blooming in your honour. 🌸";
  if (totalXP < 1000)  return "What a thriving garden! Rare species are taking notice. 🍀";
  if (totalXP < 2000)  return "Incredible! Trees are growing tall in your garden. 🌳";
  if (totalXP < 3000)  return "Almost legendary — the Golden Tree awaits one more stretch. ✨";
  return "A legendary gardener! Your Golden Tree shines for all to see. 👑";
}

export default async function GardenPage() {
  const authUser = await getAuthUserFromCookies();
  if (!authUser) redirect("/login");

  const userId = authUser.sub;
  const summary = await prisma.$transaction((tx) => getGardenSummary(tx, userId));
  const level   = computeLevel(summary.totalXP);

  return (
    <div className="max-w-6xl mx-auto space-y-5">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-garden-900">My Virtual Garden 🌿</h1>
          <p className="text-gray-500 text-sm mt-1">
            Complete habits to unlock plants and watch your garden grow in real time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="bg-garden-100 border border-garden-200 rounded-xl px-4 py-2 text-center">
            <p className="text-lg font-extrabold text-garden-700 leading-tight">{summary.totalXP}</p>
            <p className="text-[10px] text-garden-600 font-medium uppercase tracking-wide">Total XP</p>
          </div>
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-2 text-center">
            <p className="text-lg font-extrabold text-yellow-700 leading-tight">Lv {level}</p>
            <p className="text-[10px] text-yellow-600 font-medium uppercase tracking-wide">Gardener</p>
          </div>
          <div className="bg-garden-50 border border-garden-100 rounded-xl px-4 py-2 text-center">
            <p className="text-lg font-extrabold text-garden-600 leading-tight">{summary.unlockedCount}</p>
            <p className="text-[10px] text-garden-500 font-medium uppercase tracking-wide">Plants</p>
          </div>
        </div>
      </div>

      {/* ── VISUAL GARDEN SCENE ─────────────────────────────────────────── */}
      <GardenScene
        plants={summary.plants}
        totalXP={summary.totalXP}
        matureCount={summary.matureCount}
      />

      {/* ── Motivational message ────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-garden-50 to-cream-50 border border-garden-200 rounded-2xl px-5 py-3.5 flex items-center gap-3">
        <span className="text-2xl flex-shrink-0">💬</span>
        <p className="text-sm text-garden-800 font-medium italic">
          {getMotivation(summary.totalXP)}
        </p>
      </div>

      {/* ── Plant Collection Grid ───────────────────────────────────────── */}
      <Card padding="md">
        <div className="flex items-center justify-between mb-4 px-1">
          <div>
            <h2 className="text-base font-semibold text-garden-900">Plant Collection</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {summary.unlockedCount} of 20 unlocked · {summary.matureCount} at full maturity
            </p>
          </div>
        </div>
        <GardenGrid plants={summary.plants} totalXP={summary.totalXP} />
      </Card>

      {summary.unlockedCount < 20 && (
        <div className="text-center text-xs text-gray-400 pb-2">
          Next species unlocks as your XP grows — every habit counts! 🌱
        </div>
      )}
    </div>
  );
}
