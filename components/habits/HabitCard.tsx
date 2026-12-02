"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Circle,
  Flame,
  Pencil,
  Trash2,
  CalendarDays,
  Repeat,
  Target,
} from "lucide-react";

export interface HabitCardData {
  id:                string;
  name:              string;
  description:       string | null;
  category:          string;
  frequency:         string;
  dailyGoal:         number;
  completedToday:    boolean;
  currentStreak:     number;
  longestStreak:     number;
  totalCompletions:  number;
}

interface HabitCardProps {
  habit: HabitCardData;
  onToggle:    (id: string, completed: boolean) => Promise<void> | void;
  onDelete:    (id: string) => void;
  pending?:    boolean;
}

const categoryStyles: Record<string, { bg: string; text: string; emoji: string }> = {
  Health:       { bg: "bg-red-50",    text: "text-red-600",    emoji: "❤️" },
  Fitness:      { bg: "bg-orange-50", text: "text-orange-600", emoji: "💪" },
  Learning:     { bg: "bg-blue-50",   text: "text-blue-600",   emoji: "📚" },
  Mindfulness:  { bg: "bg-purple-50", text: "text-purple-600", emoji: "🧘" },
  Productivity: { bg: "bg-yellow-50", text: "text-yellow-700", emoji: "⚡" },
  Other:        { bg: "bg-gray-50",   text: "text-gray-500",   emoji: "✨" },
};

export default function HabitCard({ habit, onToggle, onDelete, pending }: HabitCardProps) {
  const cat = categoryStyles[habit.category] ?? categoryStyles.Other;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.25 }}
      className={[
        "bg-white rounded-2xl border p-5 shadow-sm transition-colors",
        habit.completedToday
          ? "border-garden-200 bg-garden-50/40"
          : "border-gray-100 hover:border-garden-200",
        pending ? "opacity-60 pointer-events-none" : "",
      ].join(" ")}
    >
      <div className="flex items-start gap-4">
        {/* ── Complete toggle ──────────────────────────────────────────── */}
        <button
          onClick={() => onToggle(habit.id, !habit.completedToday)}
          aria-label={habit.completedToday ? `Un-complete ${habit.name}` : `Complete ${habit.name}`}
          className="flex-shrink-0 mt-0.5 transition-transform hover:scale-110 active:scale-95"
        >
          {habit.completedToday ? (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 15 }}
            >
              <CheckCircle2 size={28} className="text-garden-500" />
            </motion.span>
          ) : (
            <Circle size={28} className="text-gray-300 hover:text-garden-400 transition-colors" />
          )}
        </button>

        {/* ── Content ──────────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className={[
                "font-semibold text-gray-800 truncate",
                habit.completedToday && "line-through text-gray-400",
              ].join(" ")}>
                <span className="mr-1.5">{cat.emoji}</span>
                {habit.name}
              </h3>
              {habit.description && (
                <p className="text-sm text-gray-500 truncate mt-0.5">{habit.description}</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 flex-shrink-0">
              <Link
                href={`/habits/${habit.id}/edit`}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-garden-50 hover:text-garden-600 transition-colors"
                aria-label={`Edit ${habit.name}`}
              >
                <Pencil size={15} />
              </Link>
              <button
                onClick={() => onDelete(habit.id)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                aria-label={`Delete ${habit.name}`}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>

          {/* ── Badges row ──────────────────────────────────────────────── */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className={`inline-flex items-center gap-1 text-xs font-medium ${cat.text} ${cat.bg} px-2.5 py-0.5 rounded-full`}>
              {habit.category}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-gray-500 bg-gray-50 px-2.5 py-0.5 rounded-full">
              <Repeat size={11} />
              {habit.frequency}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-gray-500 bg-gray-50 px-2.5 py-0.5 rounded-full">
              <Target size={11} />
              {habit.dailyGoal}×/day
            </span>
            {habit.currentStreak > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-full">
                <Flame size={11} />
                {habit.currentStreak}-day streak
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs text-gray-400 bg-gray-50 px-2.5 py-0.5 rounded-full">
              <CalendarDays size={11} />
              {habit.totalCompletions} total
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
