"use client";

import { motion } from "framer-motion";
import { Lock, Sprout, Leaf, Flower2, Trees } from "lucide-react";

export interface PlantCardData {
  id:          string;
  slug:        string;
  name:        string;
  emoji:       string;
  description: string;
  category:    string;
  xpThreshold: number;
  locked:      boolean;
  stage:       string | null;
  progressPct: number;
  nextStageAt:  number | null;
}

const stageConfig: Record<
  string,
  { label: string; icon: React.ReactNode; scale: string; ring: string; bar: string }
> = {
  Seed: {
    label: "Seed",
    icon: <Sprout size={14} />,
    scale: "scale-75",
    ring:  "ring-1 ring-amber-200",
    bar:   "bg-amber-400",
  },
  Sprout: {
    label: "Sprout",
    icon: <Leaf size={14} />,
    scale: "scale-100 animate-sway",
    ring:  "ring-1 ring-green-300",
    bar:   "bg-green-400",
  },
  Young: {
    label: "Young",
    icon: <Flower2 size={14} />,
    scale: "scale-110 animate-bob",
    ring:  "ring-2 ring-garden-300",
    bar:   "bg-garden-400",
  },
  Mature: {
    label: "Mature",
    icon: <Trees size={14} />,
    scale: "scale-125",
    ring:  "ring-4 ring-yellow-300/60 shadow-lg shadow-yellow-200/50",
    bar:   "bg-yellow-400",
  },
};

interface PlantCardProps {
  plant:  PlantCardData;
  index:  number;
  totalXP: number;
}

export default function PlantCard({ plant, index, totalXP }: PlantCardProps) {
  // ── Locked state ──────────────────────────────────────────────────────────
  if (plant.locked) {
    const xpNeeded = plant.xpThreshold - totalXP;
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.04, duration: 0.3 }}
        className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl p-4 flex flex-col items-center gap-2 grayscale-[0.4] relative group"
      >
        <div className="text-4xl opacity-30 blur-[1.5px] select-none">{plant.emoji}</div>
        <p className="text-sm font-semibold text-gray-400 text-center">{plant.name}</p>
        <div className="flex items-center gap-1.5 bg-gray-100 rounded-full px-3 py-1">
          <Lock size={11} className="text-gray-400" />
          <span className="text-xs text-gray-500 font-medium">{xpNeeded} XP to unlock</span>
        </div>
        {/* Tooltip on hover */}
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-44 bg-gray-800 text-white text-xs rounded-xl p-2.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
          <p className="font-semibold mb-0.5">{plant.name} 🔒</p>
          <p className="text-gray-300">{plant.description}</p>
          <p className="mt-1.5 text-garden-300">Unlocks at {plant.xpThreshold} XP ({plant.category})</p>
        </div>
      </motion.div>
    );
  }

  // ── Unlocked state ────────────────────────────────────────────────────────
  const cfg = stageConfig[plant.stage ?? "Seed"] ?? stageConfig.Seed;
  const isMature = plant.stage === "Mature";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.04, type: "spring", stiffness: 200, damping: 18 }}
      whileHover={{ y: -4 }}
      className={[
        "bg-white rounded-2xl border border-garden-100 shadow-sm p-4 flex flex-col items-center gap-2 relative group",
        isMature ? "bg-gradient-to-b from-yellow-50 to-white" : "",
      ].join(" ")}
    >
      {/* Plant emoji with stage animation */}
      <div className={`rounded-full p-3 bg-garden-50 ${cfg.ring} transition-shadow`}>
        <span className={`block text-4xl ${cfg.scale} transition-transform duration-300`}>
          {plant.emoji}
        </span>
      </div>

      {/* Name */}
      <p className="text-sm font-bold text-garden-900 text-center leading-tight">
        {plant.name}
        {isMature && <span className="ml-1">🌟</span>}
      </p>

      {/* Stage badge */}
      <div className={`flex items-center gap-1 text-xs font-semibold text-garden-700 ${isMature ? "bg-yellow-100 text-yellow-700" : "bg-garden-50"} rounded-full px-2.5 py-0.5`}>
        {cfg.icon}
        {cfg.label}
      </div>

      {/* Progress toward next stage */}
      {isMature ? (
        <p className="text-xs text-gray-400 font-medium">Fully grown 🌟</p>
      ) : (
        <div className="w-full">
          <div className="flex justify-between text-[10px] text-gray-400 mb-0.5">
            <span>Growing…</span>
            <span>{plant.nextStageAt ? `${plant.nextStageAt - totalXP} XP to ${nextStageName(plant.stage)}` : ""}</span>
          </div>
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${plant.progressPct}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className={`h-full ${cfg.bar} rounded-full`}
            />
          </div>
        </div>
      )}

      {/* Tooltip on hover */}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-44 bg-gray-800 text-white text-xs rounded-xl p-2.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
        <p className="font-semibold mb-0.5">{plant.emoji} {plant.name}</p>
        <p className="text-gray-300">{plant.description}</p>
        <p className="mt-1.5 text-garden-300">
          {cfg.label} stage · {plant.category}
        </p>
        <p className="text-gray-400">Unlocked at {plant.xpThreshold} XP</p>
      </div>
    </motion.div>
  );
}

function nextStageName(current: string | null): string {
  switch (current) {
    case "Seed":   return "Sprout";
    case "Sprout": return "Young";
    case "Young":  return "Mature";
    default:       return "full bloom";
  }
}
