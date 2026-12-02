import { redirect } from "next/navigation";
import { getAuthUserFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import HabitList from "@/components/habits/HabitList";

export const dynamic = "force-dynamic";

export default async function HabitsPage() {
  const authUser = await getAuthUserFromCookies();
  if (!authUser) redirect("/login");

  const userId = authUser.sub;

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const habits = await prisma.habit.findMany({
    where:   { userId, isActive: true },
    orderBy: { createdAt: "asc" },
    select: {
      id:          true,
      name:        true,
      description: true,
      category:    true,
      frequency:   true,
      dailyGoal:   true,
      completions: { where: { completedOn: today }, select: { id: true } },
      streak:      { select: { currentStreak: true, longestStreak: true } },
      _count:      { select: { completions: true } },
    },
  });

  const initialHabits = habits.map((h) => ({
    id:               h.id,
    name:             h.name,
    description:      h.description,
    category:         h.category,
    frequency:        h.frequency,
    dailyGoal:        h.dailyGoal,
    completedToday:   h.completions.length > 0,
    currentStreak:    h.streak?.currentStreak ?? 0,
    longestStreak:    h.streak?.longestStreak ?? 0,
    totalCompletions: h._count.completions,
  }));

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-garden-900">My Habits</h1>
        <p className="text-gray-500 text-sm mt-1">
          Track, complete, and grow. Every check feeds your garden.
        </p>
      </div>
      <HabitList initialHabits={initialHabits} />
    </div>
  );
}
