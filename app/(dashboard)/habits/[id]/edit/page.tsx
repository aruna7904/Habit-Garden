import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { getAuthUserFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Card from "@/components/ui/Card";
import HabitForm from "@/components/habits/HabitForm";

export const dynamic = "force-dynamic";

export default async function EditHabitPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const authUser = await getAuthUserFromCookies();
  if (!authUser) redirect("/login");

  const { id } = await params;

  // Fetch habit — 404 if missing, guard if not owned by this user
  const habit = await prisma.habit.findUnique({
    where:  { id },
    select: {
      id:          true,
      userId:      true,
      isActive:    true,
      name:        true,
      description: true,
      category:    true,
      frequency:   true,
      dailyGoal:   true,
    },
  });

  if (!habit || !habit.isActive)    notFound();
  if (habit.userId !== authUser.sub) notFound(); // don't reveal existence

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <Link
          href="/habits"
          className="text-sm text-garden-600 hover:text-garden-800 font-medium transition-colors"
        >
          ← Back to habits
        </Link>
        <h1 className="text-2xl font-bold text-garden-900 mt-2">Edit Habit ✏️</h1>
        <p className="text-gray-500 text-sm mt-1">
          Update the details of &ldquo;{habit.name}&rdquo;.
        </p>
      </div>

      <Card padding="lg">
        <HabitForm
          mode="edit"
          habitId={habit.id}
          initial={{
            name:        habit.name,
            description: habit.description ?? "",
            category:    habit.category,
            frequency:   habit.frequency,
            dailyGoal:   habit.dailyGoal,
          }}
        />
      </Card>
    </div>
  );
}
