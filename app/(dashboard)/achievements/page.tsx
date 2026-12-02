import { redirect } from "next/navigation";
import { getAuthUserFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Card from "@/components/ui/Card";
import AchievementCard from "@/components/achievements/AchievementCard";

export const dynamic = "force-dynamic";

export default async function AchievementsPage() {
  const authUser = await getAuthUserFromCookies();
  if (!authUser) redirect("/login");

  const userId = authUser.sub;

  const [allAchievements, earnedRecords] = await Promise.all([
    prisma.achievement.findMany({
      where:   { slug: { not: { startsWith: "streak-milestone-" } } },
      orderBy: { slug: "asc" },
    }),
    prisma.userAchievement.findMany({
      where:   { userId },
      select:  { achievementId: true, earnedAt: true },
      orderBy: { earnedAt: "desc" },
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
      earnedAt:    earnedAt ? earnedAt.toISOString() : null,
    };
  });

  // Sort: earned first (newest first), then unearned alphabetically
  const sorted = [
    ...achievements.filter((a) => a.earned).sort((x, y) =>
      (y.earnedAt ?? "").localeCompare(x.earnedAt ?? "")
    ),
    ...achievements.filter((a) => !a.earned),
  ];

  const earnedCount = achievements.filter((a) => a.earned).length;
  const totalCount  = achievements.length;
  const pct         = totalCount > 0 ? Math.round((earnedCount / totalCount) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-garden-900">Achievements 🏆</h1>
        <p className="text-gray-500 text-sm mt-1">
          Milestones earned through consistent habits and garden growth.
        </p>
      </div>

      {/* ── Progress overview ───────────────────────────────────────────── */}
      <Card padding="sm">
        <div className="flex items-center gap-4 px-2 py-1">
          <div className="bg-yellow-100 rounded-xl px-4 py-2 text-center flex-shrink-0">
            <p className="text-2xl font-extrabold text-yellow-700">{earnedCount}</p>
            <p className="text-[10px] text-yellow-600 font-medium uppercase tracking-wide">
              of {totalCount} earned
            </p>
          </div>
          <div className="flex-1">
            <div className="flex justify-between text-xs text-gray-400 mb-1.5">
              <span>{earnedCount} badges unlocked</span>
              <span className="font-semibold text-garden-600">{pct}%</span>
            </div>
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-yellow-400 to-amber-500 rounded-full transition-all duration-700"
                style={{ width: `${pct}%` }}
              />
            </div>
            {earnedCount === totalCount && (
              <p className="text-xs text-yellow-600 font-semibold mt-1.5 text-center">
                🎉 You&apos;ve earned every achievement — legendary gardener!
              </p>
            )}
          </div>
        </div>
      </Card>

      {/* ── Achievements grid ───────────────────────────────────────────── */}
      {earnedCount > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3 px-1">
            Earned ({earnedCount})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sorted
              .filter((a) => a.earned)
              .map((a, i) => (
                <AchievementCard key={a.id} achievement={a} index={i} />
              ))}
          </div>
        </div>
      )}

      {/* Unearned */}
      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3 px-1">
          {earnedCount === 0 ? `All Achievements (${totalCount})` : `Locked (${totalCount - earnedCount})`}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sorted
            .filter((a) => !a.earned)
            .map((a, i) => (
              <AchievementCard key={a.id} achievement={a} index={earnedCount + i} />
            ))}
        </div>
      </div>

      {/* All-earned empty state */}
      {totalCount - earnedCount === 0 && earnedCount > 0 && (
        <div className="text-center py-8">
          <div className="text-5xl mb-3">👑</div>
          <p className="text-garden-700 font-semibold">
            All achievements unlocked — you&apos;re a master gardener!
          </p>
        </div>
      )}
    </div>
  );
}
