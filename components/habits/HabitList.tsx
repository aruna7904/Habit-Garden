"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { Plus, Filter, CheckCircle2, Circle, ListFilter, Leaf } from "lucide-react";
import HabitCard, { HabitCardData } from "./HabitCard";

type StatusFilter = "all" | "pending" | "completed";
type SortOrder    = "newest" | "streak" | "name";

const CATEGORIES = ["All", "Health", "Fitness", "Learning", "Mindfulness", "Productivity", "Other"] as const;

interface HabitListProps {
  initialHabits: HabitCardData[];
}

export default function HabitList({ initialHabits }: HabitListProps) {
  const [habits,     setHabits]     = useState(initialHabits);
  const [status,     setStatus]     = useState<StatusFilter>("all");
  const [category,   setCategory]   = useState<string>("All");
  const [sort,       setSort]       = useState<SortOrder>("newest");
  const [toggling,   setToggling]   = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting,   setDeleting]   = useState(false);
  const [toast,      setToast]     = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  // ── Toggle completion (optimistic) ────────────────────────────────────────
  async function handleToggle(id: string, completed: boolean) {
    const original = habits.find((h) => h.id === id);
    if (!original) return;

    setToggling(id);

    // Optimistic update
    setHabits((prev) =>
      prev.map((h) =>
        h.id === id
          ? { ...h, completedToday: completed, currentStreak: completed ? h.currentStreak + 1 : Math.max(0, h.currentStreak - 1) }
          : h
      )
    );

    try {
      const res = await fetch(`/api/habits/${id}/complete`, {
        method: completed ? "POST" : "DELETE",
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (completed && data.xpGained > 0) {
        showToast(`+${data.xpGained} XP earned! 🌱`);
      }
    } catch {
      // Revert
      setHabits((prev) =>
        prev.map((h) => (h.id === id ? { ...h, completedToday: original.completedToday, currentStreak: original.currentStreak } : h))
      );
      showToast("Something went wrong — try again");
    } finally {
      setToggling(null);
    }
  }

  // ── Delete habit ──────────────────────────────────────────────────────────
  async function handleDelete(id: string) {
    setDeleting(true);
    try {
      const res = await fetch(`/api/habits/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setHabits((prev) => prev.filter((h) => h.id !== id));
      setConfirmDelete(null);
      showToast("Habit deleted");
    } catch {
      showToast("Could not delete habit");
    } finally {
      setDeleting(false);
    }
  }

  // ── Filtering + sorting ───────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...habits];

    if (status !== "all") {
      list = list.filter((h) => (status === "completed" ? h.completedToday : !h.completedToday));
    }
    if (category !== "All") {
      list = list.filter((h) => h.category === category);
    }

    switch (sort) {
      case "streak":
        list.sort((a, b) => b.currentStreak - a.currentStreak);
        break;
      case "name":
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default: // newest — reverse insertion order (page passes createdAt asc; we reverse)
        list.reverse();
    }

    return list;
  }, [habits, status, category, sort]);

  const completedCount = habits.filter((h) => h.completedToday).length;
  const pct            = habits.length > 0 ? Math.round((completedCount / habits.length) * 100) : 0;

  // ── Empty state ───────────────────────────────────────────────────────────
  if (habits.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-6xl mb-4">🌱</div>
        <h3 className="text-xl font-semibold text-garden-900 mb-2">Your garden awaits</h3>
        <p className="text-gray-500 mb-6 max-w-sm mx-auto">
          You haven&apos;t planted any habits yet. Create your first one and watch your garden grow!
        </p>
        <Link
          href="/habits/new"
          className="inline-flex items-center gap-2 bg-garden-500 hover:bg-garden-600 text-white px-6 py-3 rounded-xl font-medium transition-colors shadow-sm shadow-garden-200"
        >
          <Plus size={18} /> Create Your First Habit
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ── Summary + progress ─────────────────────────────────────────── */}
      <div className="flex items-center gap-3 bg-white border border-garden-100 rounded-2xl px-5 py-4 shadow-sm">
        <Leaf size={20} className="text-garden-500 flex-shrink-0" />
        <div className="flex-1">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>{completedCount} of {habits.length} completed today</span>
            <span className="font-semibold text-garden-700">{pct}%</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-garden-400 to-garden-600 rounded-full transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        <Link
          href="/habits/new"
          className="flex items-center gap-1.5 bg-garden-500 hover:bg-garden-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors flex-shrink-0"
        >
          <Plus size={15} /> New
        </Link>
      </div>

      {/* ── Filter bar ─────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Status pills */}
        <div className="flex bg-white border border-gray-200 rounded-xl p-1 gap-1">
          <button
            onClick={() => setStatus("all")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              status === "all" ? "bg-garden-100 text-garden-700" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <ListFilter size={14} /> All
            <span className="text-xs bg-white/70 rounded-full px-1.5">{habits.length}</span>
          </button>
          <button
            onClick={() => setStatus("pending")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              status === "pending" ? "bg-amber-100 text-amber-700" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <Circle size={14} /> Pending
            <span className="text-xs bg-white/70 rounded-full px-1.5">{habits.length - completedCount}</span>
          </button>
          <button
            onClick={() => setStatus("completed")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              status === "completed" ? "bg-garden-100 text-garden-700" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <CheckCircle2 size={14} /> Done
            <span className="text-xs bg-white/70 rounded-full px-1.5">{completedCount}</span>
          </button>
        </div>

        {/* Category select */}
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-600 focus:ring-2 focus:ring-garden-400 focus:border-transparent outline-none"
          aria-label="Filter by category"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c === "All" ? "All Categories" : c}</option>
          ))}
        </select>

        {/* Sort select */}
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortOrder)}
          className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-600 focus:ring-2 focus:ring-garden-400 focus:border-transparent outline-none"
          aria-label="Sort habits"
        >
          <option value="newest">Newest first</option>
          <option value="streak">Best streak</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>

      {/* ── Habit cards ─────────────────────────────────────────────────── */}
      <AnimatePresence mode="popLayout">
        {filtered.length === 0 ? (
          <div className="text-center py-12 bg-white border border-dashed border-gray-200 rounded-2xl">
            <Filter size={28} className="mx-auto text-gray-300 mb-2" />
            <p className="text-sm text-gray-400">No habits match these filters</p>
          </div>
        ) : (
          filtered.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              onToggle={handleToggle}
              onDelete={setConfirmDelete}
              pending={toggling === habit.id}
            />
          ))
        )}
      </AnimatePresence>

      {/* ── Delete confirmation modal ──────────────────────────────────── */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setConfirmDelete(null)}>
          <div
            className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-4xl mb-3">🗑️</div>
            <h3 className="text-lg font-semibold text-gray-800 mb-1">Delete this habit?</h3>
            <p className="text-sm text-gray-500 mb-5">
              This permanently removes the habit and its entire completion history. This cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(confirmDelete)}
                disabled={deleting}
                className="px-4 py-2 text-sm font-medium bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white rounded-xl transition-colors"
              >
                {deleting ? "Deleting…" : "Delete Habit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ──────────────────────────────────────────────────────── */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-garden-700 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium z-50 animate-bounce">
          {toast}
        </div>
      )}
    </div>
  );
}
