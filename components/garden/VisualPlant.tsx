"use client";

import { motion, type TargetAndTransition } from "framer-motion";

interface VisualPlantProps {
  emoji:  string;
  name:   string;
  stage:  string;
  x:      number;
  index:  number;
  onClick?: () => void;
}

const stageScale: Record<string, number> = {
  Seed:   0.55,
  Sprout: 0.75,
  Young:  1.0,
  Mature: 1.35,
};

const stageAnim: Record<string, TargetAndTransition> = {
  Seed:   { scale: [0.55, 0.57, 0.55], transition: { repeat: Infinity, duration: 3 } },
  Sprout: { rotate: [-4, 4, -4],        transition: { repeat: Infinity, duration: 2.5, ease: "easeInOut" } },
  Young:  { y: [0, -4, 0], rotate: [-2, 2, -2], transition: { repeat: Infinity, duration: 2, ease: "easeInOut" } },
  Mature: { y: [0, -6, 0], scale: [1.35, 1.38, 1.35], transition: { repeat: Infinity, duration: 2.5, ease: "easeInOut" } },
};

/** Glow colour per stage */
const stageGlow: Record<string, string> = {
  Seed:   "drop-shadow(0 2px 4px rgba(180,160,80,0.3))",
  Sprout: "drop-shadow(0 2px 8px rgba(34,197,94,0.4))",
  Young:  "drop-shadow(0 4px 12px rgba(34,197,94,0.5))",
  Mature: "drop-shadow(0 0 16px rgba(250,204,21,0.7)) drop-shadow(0 0 32px rgba(250,204,21,0.3))",
};

export default function VisualPlant({ emoji, name, stage, x, index, onClick }: VisualPlantProps) {
  const scale = stageScale[stage] ?? 0.75;
  const anim  = stageAnim[stage]  ?? stageAnim.Sprout;
  const glow  = stageGlow[stage]  ?? "";

  // Slight random vertical offset so plants don't all sit on exactly the same baseline
  const yOffset = ((index * 7 + x) % 12) - 6;

  return (
    <motion.div
      initial={{ scale: 0, opacity: 0, y: 20 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, type: "spring", stiffness: 200, damping: 15 }}
      className="absolute flex flex-col items-center cursor-pointer group"
      style={{
        left:      `${x}%`,
        bottom:    `${28 + yOffset}px`,
        transform: "translateX(-50%)",
        zIndex:    Math.round(x),
      }}
      onClick={onClick}
      whileHover={{ scale: scale * 1.15, zIndex: 50 }}
      title={`${name} — ${stage}`}
    >
      {/* Plant emoji */}
      <motion.span
        animate={anim}
        style={{
          fontSize:   `${Math.round(scale * 48)}px`,
          lineHeight: 1,
          filter:     glow,
          display:    "inline-block",
        }}
      >
        {emoji}
      </motion.span>

      {/* Tooltip on hover */}
      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-gray-900/90 text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-xl whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-lg">
        {emoji} {name}
        <span className="ml-1.5 text-garden-300 font-normal">{stage}</span>
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900/90" />
      </div>

      {/* Soil mound under mature plants */}
      {stage === "Mature" && (
        <div className="w-10 h-2 bg-amber-800/40 rounded-full blur-sm -mt-1" />
      )}
    </motion.div>
  );
}
