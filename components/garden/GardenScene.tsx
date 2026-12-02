"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import VisualPlant from "./VisualPlant";
import type { PlantCardData } from "./PlantCard";

interface GardenSceneProps {
  plants:      PlantCardData[];
  totalXP:     number;
  matureCount: number;
}

/** Sky gradient based on progress */
function getSkyGradient(matureCount: number) {
  if (matureCount >= 6) return "from-blue-400 via-purple-300 to-pink-200"; // magical evening
  if (matureCount >= 3) return "from-blue-400 via-sky-300 to-cyan-200";   // bright day
  if (matureCount >= 1) return "from-blue-300 via-sky-200 to-blue-100";   // morning
  return "from-slate-300 via-gray-200 to-blue-100";                        // overcast / empty
}

/** Ground gradient */
function getGroundGradient(matureCount: number) {
  if (matureCount >= 6) return "from-green-700 to-green-500";
  if (matureCount >= 3) return "from-green-600 to-green-400";
  if (matureCount >= 1) return "from-green-500 to-green-300";
  return "from-amber-700 to-amber-500";  // bare soil
}

/** Distribute plants across the scene width */
function distributePlants(plants: PlantCardData[]): Array<PlantCardData & { sceneX: number }> {
  const count = plants.length;
  if (count === 0) return [];
  return plants.map((p, i) => ({
    ...p,
    // Keep plants in the 8%–92% range to avoid clipping at edges
    sceneX: 8 + (84 / Math.max(count - 1, 1)) * i,
  }));
}

/** Randomly-ish positioned clouds (deterministic from index) */
function Cloud({ x, y, size, delay }: { x: number; y: number; size: number; delay: number }) {
  return (
    <motion.div
      className="absolute text-white/70 select-none pointer-events-none"
      style={{ left: `${x}%`, top: `${y}%`, fontSize: `${size}px` }}
      animate={{ x: [0, 20, 0] }}
      transition={{ repeat: Infinity, duration: 8 + delay * 2, ease: "easeInOut", delay }}
    >
      ☁️
    </motion.div>
  );
}

export default function GardenScene({ plants, totalXP, matureCount }: GardenSceneProps) {
  const [selectedPlant, setSelectedPlant] = useState<PlantCardData | null>(null);

  const unlockedPlants = plants.filter((p) => !p.locked);
  const distributed    = distributePlants(unlockedPlants);

  const skyGradient    = getSkyGradient(matureCount);
  const groundGradient = getGroundGradient(matureCount);
  const isEmpty        = unlockedPlants.length === 0;

  const clouds = [
    { x: 10, y: 8,  size: 32, delay: 0 },
    { x: 35, y: 5,  size: 24, delay: 1.5 },
    { x: 60, y: 10, size: 36, delay: 0.8 },
    { x: 80, y: 6,  size: 28, delay: 2.2 },
  ];

  return (
    <div className="space-y-3">
      {/* ── Garden Scene ────────────────────────────────────────────────── */}
      <div
        className={`relative w-full overflow-hidden rounded-2xl border-2 border-garden-200 shadow-xl bg-gradient-to-b ${skyGradient}`}
        style={{ height: "340px" }}
        role="img"
        aria-label={`Visual garden scene with ${unlockedPlants.length} plants`}
      >
        {/* Sun */}
        <motion.div
          className="absolute text-yellow-300 select-none pointer-events-none"
          style={{ top: "8%", right: "6%", fontSize: "52px" }}
          animate={{ scale: [1, 1.08, 1], rotate: [0, 5, -5, 0] }}
          transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
        >
          {matureCount >= 6 ? "🌙" : "☀️"}
        </motion.div>

        {/* Clouds */}
        {matureCount >= 1 && clouds.map((c, i) => (
          <Cloud key={i} {...c} />
        ))}

        {/* Stars for magical tier */}
        {matureCount >= 6 && (
          <div className="absolute inset-0 pointer-events-none">
            {[...Array(12)].map((_, i) => (
              <motion.span
                key={i}
                className="absolute text-yellow-200 text-xs select-none"
                style={{
                  left: `${5 + (i * 8.5) % 90}%`,
                  top:  `${3 + (i * 7)   % 35}%`,
                }}
                animate={{ opacity: [0.2, 1, 0.2] }}
                transition={{ repeat: Infinity, duration: 2 + (i % 3), delay: i * 0.3 }}
              >
                ✨
              </motion.span>
            ))}
          </div>
        )}

        {/* Butterflies for lush tier */}
        {matureCount >= 3 && (
          <>
            <motion.span
              className="absolute text-2xl select-none pointer-events-none"
              style={{ left: "15%", top: "30%" }}
              animate={{ x: [0, 60, 0], y: [0, -20, 0] }}
              transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
            >🦋</motion.span>
            <motion.span
              className="absolute text-xl select-none pointer-events-none"
              style={{ left: "70%", top: "25%" }}
              animate={{ x: [0, -50, 0], y: [0, 15, 0] }}
              transition={{ repeat: Infinity, duration: 9, ease: "easeInOut", delay: 2 }}
            >🦋</motion.span>
          </>
        )}

        {/* Ground / grass */}
        <div
          className={`absolute bottom-0 left-0 right-0 bg-gradient-to-b ${groundGradient} rounded-b-2xl`}
          style={{ height: "90px" }}
        >
          {/* Grass blades */}
          <div className="absolute top-0 left-0 right-0 flex justify-around -translate-y-3">
            {Array.from({ length: 24 }, (_, i) => (
              <motion.span
                key={i}
                className="text-green-500 select-none"
                style={{ fontSize: `${12 + (i % 5) * 3}px` }}
                animate={{ rotate: [-(2 + i % 4), (2 + i % 4), -(2 + i % 4)] }}
                transition={{ repeat: Infinity, duration: 2 + (i % 3) * 0.5, ease: "easeInOut", delay: i * 0.1 }}
              >
                {isEmpty ? "." : "🌾"}
              </motion.span>
            ))}
          </div>

          {/* Soil texture stripes */}
          <div className="absolute bottom-0 left-0 right-0 h-6 opacity-20">
            {Array.from({ length: 8 }, (_, i) => (
              <div
                key={i}
                className="absolute h-1 bg-amber-900 rounded-full"
                style={{ left: `${i * 13}%`, bottom: `${4 + (i % 3) * 6}px`, width: `${8 + (i % 4) * 3}%` }}
              />
            ))}
          </div>
        </div>

        {/* ── Plants planted in scene ─────────────────────────────────── */}
        {distributed.map((plant, i) => (
          <VisualPlant
            key={plant.id}
            emoji={plant.emoji}
            name={plant.name}
            stage={plant.stage ?? "Seed"}
            x={plant.sceneX}
            index={i}
            onClick={() => setSelectedPlant(selectedPlant?.id === plant.id ? null : plant)}
          />
        ))}

        {/* Empty scene overlay */}
        {isEmpty && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pb-16">
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 2.5 }}
              className="text-5xl mb-3"
            >
              🌍
            </motion.div>
            <p className="text-gray-600 font-semibold text-sm">Your garden is empty</p>
            <p className="text-gray-400 text-xs mt-1">Complete habits to unlock your first plant!</p>
          </div>
        )}

        {/* XP overlay badge */}
        <div className="absolute top-3 left-3 bg-black/30 backdrop-blur-sm text-white text-xs font-bold px-2.5 py-1.5 rounded-xl">
          {totalXP} XP · {unlockedPlants.length} plants
        </div>
      </div>

      {/* ── Plant detail panel ───────────────────────────────────────── */}
      <AnimatePresence>
        {selectedPlant && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="bg-white border border-garden-200 rounded-2xl p-4 shadow-sm flex items-center gap-4"
          >
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-4xl flex-shrink-0 ${
              selectedPlant.stage === "Mature" ? "bg-yellow-50" : "bg-garden-50"
            }`}>
              {selectedPlant.emoji}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-garden-900">{selectedPlant.name}</h3>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  selectedPlant.stage === "Mature"
                    ? "bg-yellow-100 text-yellow-700"
                    : "bg-garden-100 text-garden-700"
                }`}>
                  {selectedPlant.stage} {selectedPlant.stage === "Mature" ? "🌟" : ""}
                </span>
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                  {selectedPlant.category}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-1">{selectedPlant.description}</p>
              {selectedPlant.stage !== "Mature" && selectedPlant.nextStageAt && (
                <div className="mt-2">
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>Progress to {nextStageName(selectedPlant.stage)}</span>
                    <span>{selectedPlant.nextStageAt - totalXP} XP needed</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${selectedPlant.progressPct}%` }}
                      transition={{ duration: 0.6 }}
                      className="h-full bg-garden-400 rounded-full"
                    />
                  </div>
                </div>
              )}
            </div>
            <button
              onClick={() => setSelectedPlant(null)}
              className="w-8 h-8 flex items-center justify-center rounded-xl text-gray-400 hover:bg-gray-100 flex-shrink-0"
              aria-label="Close"
            >✕</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Scene legend ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400 px-1">
        <span>Click any plant to see details</span>
        <span>·</span>
        <span className="flex items-center gap-1">🌱 Seed</span>
        <span className="flex items-center gap-1">🌿 Sprout (sways)</span>
        <span className="flex items-center gap-1">🌸 Young (bobs)</span>
        <span className="flex items-center gap-1">🌟 Mature (glows)</span>
      </div>
    </div>
  );
}

function nextStageName(stage: string | null): string {
  switch (stage) {
    case "Seed":   return "Sprout";
    case "Sprout": return "Young";
    case "Young":  return "Mature";
    default:       return "Full Bloom";
  }
}
