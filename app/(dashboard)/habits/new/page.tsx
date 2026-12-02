import { redirect } from "next/navigation";
import { getAuthUserFromCookies } from "@/lib/auth";
import Card from "@/components/ui/Card";
import HabitForm from "@/components/habits/HabitForm";

export const dynamic = "force-dynamic";

export default async function NewHabitPage() {
  const authUser = await getAuthUserFromCookies();
  if (!authUser) redirect("/login");

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-garden-900">Plant a New Habit 🌱</h1>
        <p className="text-gray-500 text-sm mt-1">
          Every habit you complete earns XP and grows your garden.
        </p>
      </div>

      <Card padding="lg">
        <HabitForm mode="create" />
      </Card>

      <p className="text-center text-xs text-gray-400 mt-4">
        Tip: start small — a 1-minute habit done daily beats a 30-minute habit done never.
      </p>
    </div>
  );
}
