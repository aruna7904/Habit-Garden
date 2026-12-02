"use client";

import { useState, useMemo } from "react";
import { AnimatePresence } from "framer-motion";
import { Leaf, Lock, Trees, Sparkles, Grid2X2, Rows2 } from "lucide-react";
import PlantCard, { PlantCardData } from "./PlantCard";

type FilterMode = "all" | "unlocked" | "locked" | "mature";

interface GardenGridProps {
  plants:  PlantCardData[];
  totalXP: number;
}

const filterTabs: { mode: FilterMode; label: string; icon: React.ReactNode }[] = [
  { mode: "all",       label: "All",         icon: <Grid2X2 size={14} /> },
  { mode: "unlocked",  label: "Unlocked",    icon: <Leaf     size={14} /> },
  { mode: "mature",    label: "Mature",      icon: <Trees    size={14} /> },
  { mode: "locked",    label: "Locked",      icon: <Lock     size={14} /> },
];

export default function GardenGrid({ plants, totalXP }: GardenGridProps) {
  const [filter, setFilter] = useState<FilterMode>("all");
  const [compact, setCompact] = useState(false);

  const counts = useMemo(
    () => ({
      all:       plants.length,
      unlocked:  plants.filter((p) => !p.locked).length,
      locked:    plants.filter((p) => p.locked).length,
      mature:    plants.filter((p) => p.stage === "Mature").length,
    }),
    [plants]
  );

  const filtered = useMemo(() => {
    switch (filter) {
      case "unlocked": return plants.filter((p) => !p.locked);
      case "locked":   return plants.filter((p) =>  p.locked);
      case "mature":   return plants.filter((p) => p.stage === "Mature");
      default:         return plants;
    }
  }, [plants, filter]);

  return (
    <div className="space-y-4">
      {/* ── Filter bar ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex bg-white border border-gray-200 rounded-xl p-1 gap-1">
          {filterTabs.map((tab) => (
            <button
              key={tab.mode}
              onClick={() => setFilter(tab.mode)}
              className={[
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                filter === tab.mode
                  ? "bg-garden-100 text-garden-700"
                  : "text-gray-500 hover:text-gray-700",
              ].join(" ")}
              aria-pressed={filter === tab.mode}
            >
              {tab.icon}
              {tab.label}
              <span className="text-xs bg-white/70 rounded-full px-1.5">
                {counts[tab.mode]}
              </span>
            </button>
          ))}
        </div>

        <button
          onClick={() => setCompact((v) => !v)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm text-gray-500 hover:bg-white hover:text-garden-700 border border-transparent hover:border-gray-200 transition-colors"
          aria-label={compact ? "Show large cards" : "Show compact grid"}
        >
          {compact ? <Grid2X2 size={15} /> : <Rows2 size={15} />}
          {compact ? "Large" : "Compact"}
        </button>
      </div>

      {/* ── Grid ───────────────────────────────────────────────────────── */}
      <AnimatePresence mode="popLayout">
        <div
          key={filter}
          className={
            compact
              ? "grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2.5"
              : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
          }
        >
          {filtered.map((plant, i) => (
            <PlantCard
              key={plant.id}
              plant={plant}
              index={i}
              totalXP={totalXP}
            />
          ))}
        </div>
      </AnimatePresence>

      {/* ── Empty filter result ────────────────────────────────────────── */}
      {filtered.length === 0 && (
        <div className="text-center py-12 bg-white border border-dashed border-gray-200 rounded-2xl">
          <Sparkles size={28} className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm text-gray-400">
            {filter === "mature"
              ? "No mature plants yet — keep completing habits!"
              : "Nothing to show here"}
          </p>
        </div>
      )}
    </div>
  );
}
