"use client";

import { useState } from "react";
import { CheckCircle2, Circle, Flame } from "lucide-react";

interface Habit {
  id:            string;
  name:          string;
  category:      string;
  completedToday: boolean;
  currentStreak: number;
}

const categoryEmoji: Record<string, string> = {
  Health:        "❤️",
  Fitness:       "💪",
  Learning:      "📚",
  Mindfulness:   "🧘",
  Productivity:  "⚡",
  Other:         "✨",
};

interface TodayChecklistProps {
  habits: Habit[];
  onToggle?: (id: string, completed: boolean) => void;
}

export default function TodayChecklist({ habits, onToggle }: TodayChecklistProps) {
  const [localHabits, setLocalHabits] = useState<Habit[]>(habits);
  const [loading,     setLoading]     = useState<string | null>(null);

  if (localHabits.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-4xl mb-2">🌱</div>
        <p className="text-gray-500 text-sm">No habits yet — create your first one!</p>
      </div>
    );
  }

  async function toggle(habit: Habit) {
    if (loading) return;
    setLoading(habit.id);

    const wasCompleted = habit.completedToday;

    // Optimistic update
    setLocalHabits((prev) =>
      prev.map((h) => h.id === habit.id ? { ...h, completedToday: !wasCompleted } : h)
    );

    try {
      const method = wasCompleted ? "DELETE" : "POST";
      const res    = await fetch(`/api/habits/${habit.id}/complete`, { method });
      if (!res.ok) throw new Error("Failed");
      onToggle?.(habit.id, !wasCompleted);
    } catch {
      // Revert on failure
      setLocalHabits((prev) =>
        prev.map((h) => h.id === habit.id ? { ...h, completedToday: wasCompleted } : h)
      );
    } finally {
      setLoading(null);
    }
  }

  const completed = localHabits.filter((h) => h.completedToday).length;
  const pct       = Math.round((completed / localHabits.length) * 100);

  return (
    <div className="space-y-3">
      {/* Progress bar */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-garden-500 rounded-full transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="text-sm font-semibold text-garden-700 w-10 text-right">{pct}%</span>
      </div>

      {/* Habit rows */}
      {localHabits.map((habit) => (
        <button
          key={habit.id}
          onClick={() => toggle(habit)}
          disabled={loading === habit.id}
          className={[
            "w-full flex items-center gap-3 p-3 rounded-xl border transition-all duration-150 text-left",
            habit.completedToday
              ? "bg-garden-50 border-garden-200"
              : "bg-white border-gray-100 hover:border-garden-200 hover:bg-garden-50/50",
            loading === habit.id ? "opacity-60 cursor-wait" : "",
          ].join(" ")}
        >
          {/* Check icon */}
          <span className={`flex-shrink-0 transition-colors ${habit.completedToday ? "text-garden-500" : "text-gray-300"}`}>
            {habit.completedToday
              ? <CheckCircle2 size={22} />
              : <Circle       size={22} />
            }
          </span>

          {/* Category emoji */}
          <span className="text-lg flex-shrink-0">
            {categoryEmoji[habit.category] ?? "✨"}
          </span>

          {/* Name */}
          <span className={`flex-1 text-sm font-medium transition-colors ${habit.completedToday ? "line-through text-gray-400" : "text-gray-800"}`}>
            {habit.name}
          </span>

          {/* Streak */}
          {habit.currentStreak > 0 && (
            <span className="flex items-center gap-1 text-xs font-medium text-orange-500 bg-orange-50 px-2 py-0.5 rounded-full flex-shrink-0">
              <Flame size={11} />
              {habit.currentStreak}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
