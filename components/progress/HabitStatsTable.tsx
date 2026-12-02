"use client";

import { useState } from "react";
import { Flame, Trophy, CalendarDays, ChevronDown, ChevronUp } from "lucide-react";

export interface HabitStat {
  id:               string;
  name:             string;
  category:         string;
  totalCompletions: number;
  currentStreak:    number;
  longestStreak:    number;
  completedToday:   boolean;
}

interface HabitStatsTableProps {
  habits: HabitStat[];
}

const categoryEmoji: Record<string, string> = {
  Health: "❤️", Fitness: "💪", Learning: "📚",
  Mindfulness: "🧘", Productivity: "⚡", Other: "✨",
};

type SortKey = "name" | "totalCompletions" | "currentStreak" | "longestStreak";

export default function HabitStatsTable({ habits }: HabitStatsTableProps) {
  const [sortKey, setSortKey]   = useState<SortKey>("totalCompletions");
  const [sortAsc, setSortAsc]   = useState(false);

  if (habits.length === 0) {
    return (
      <div className="text-center py-10">
        <div className="text-3xl mb-2">📋</div>
        <p className="text-sm text-gray-400">No habit stats yet — create and complete some habits first!</p>
      </div>
    );
  }

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortAsc((v) => !v);
    else { setSortKey(key); setSortAsc(false); }
  }

  const sorted = [...habits].sort((a, b) => {
    const av = a[sortKey], bv = b[sortKey];
    if (typeof av === "number" && typeof bv === "number") {
      return sortAsc ? av - bv : bv - av;
    }
    return sortAsc ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
  });

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ChevronDown size={12} className="text-gray-300" />;
    return sortAsc
      ? <ChevronUp   size={12} className="text-garden-500" />
      : <ChevronDown size={12} className="text-garden-500" />;
  }

  function HeaderCell({ col, label, title }: { col: SortKey; label: string; title?: string }) {
    return (
      <th
        scope="col"
        onClick={() => handleSort(col)}
        className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer hover:text-garden-600 select-none"
        aria-sort={sortKey === col ? (sortAsc ? "ascending" : "descending") : "none"}
        title={title}
      >
        <span className="flex items-center gap-1">{label} <SortIcon col={col} /></span>
      </th>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-100">
      <table className="w-full text-sm" aria-label="Per-habit statistics">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            <HeaderCell col="name"             label="Habit"       />
            <HeaderCell col="totalCompletions" label="Total"       title="All-time completions" />
            <HeaderCell col="currentStreak"    label="Streak"      title="Current consecutive-day streak" />
            <HeaderCell col="longestStreak"    label="Best Streak" title="Longest streak ever" />
            <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Today
            </th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((habit, i) => (
            <tr
              key={habit.id}
              className={`border-b border-gray-50 transition-colors hover:bg-garden-50/40 ${i % 2 === 0 ? "" : "bg-gray-50/30"}`}
            >
              {/* Name + category */}
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="text-base">{categoryEmoji[habit.category] ?? "✨"}</span>
                  <span className="font-medium text-gray-800 truncate max-w-[180px]">{habit.name}</span>
                </div>
              </td>

              {/* Total completions */}
              <td className="px-4 py-3">
                <span className="flex items-center gap-1.5 font-semibold text-garden-700">
                  <CalendarDays size={13} className="text-garden-400" />
                  {habit.totalCompletions}
                </span>
              </td>

              {/* Current streak */}
              <td className="px-4 py-3">
                <span className={`flex items-center gap-1.5 font-bold ${habit.currentStreak > 0 ? "text-orange-600" : "text-gray-400"}`}>
                  <Flame size={13} />
                  {habit.currentStreak > 0 ? `${habit.currentStreak}d` : "—"}
                </span>
              </td>

              {/* Longest streak */}
              <td className="px-4 py-3">
                <span className="flex items-center gap-1.5 text-gray-600">
                  <Trophy size={13} className="text-yellow-500" />
                  {habit.longestStreak > 0 ? `${habit.longestStreak}d` : "—"}
                </span>
              </td>

              {/* Today status */}
              <td className="px-4 py-3">
                {habit.completedToday
                  ? <span className="text-garden-500 font-semibold text-xs">✓ Done</span>
                  : <span className="text-gray-400 text-xs">Pending</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
