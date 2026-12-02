"use client";

interface GardenBackgroundProps {
  matureCount: number;
  unlockedCount: number;
}

/** Garden tier thresholds */
function getTier(matureCount: number): 0 | 1 | 2 | 3 {
  if (matureCount >= 6) return 3;
  if (matureCount >= 3) return 2;
  if (matureCount >= 1) return 1;
  return 0;
}

const tierConfig = {
  0: {
    label: "Bare Soil",
    bg: "from-amber-50 via-amber-100/60 to-amber-50",
    desc: "Your garden is just getting started. Complete habits to plant your first seed!",
    emoji: "🌍",
    decorations: [],
  },
  1: {
    label: "Budding Garden",
    bg: "from-garden-50 via-green-100/60 to-cream-50",
    desc: "Something's growing! Keep up those habits to help your plants thrive.",
    emoji: "🌿",
    decorations: ["🍃", "🌱", "🍃"],
  },
  2: {
    label: "Lush Garden",
    bg: "from-garden-100 via-garden-50 to-cream-50",
    desc: "Your garden is flourishing! The flowers are blooming beautifully.",
    emoji: "🌸",
    decorations: ["🦋", "🌸", "🌼", "🦋"],
  },
  3: {
    label: "Enchanted Garden",
    bg: "from-garden-200 via-garden-100 to-green-50",
    desc: "An enchanted garden! Your dedication has created something truly magical.",
    emoji: "✨",
    decorations: ["✨", "🦋", "🌺", "🦋", "✨", "🌸"],
  },
};

export default function GardenBackground({
  matureCount,
  unlockedCount,
}: GardenBackgroundProps) {
  const tier   = getTier(matureCount);
  const config = tierConfig[tier];

  return (
    <div
      className={`relative bg-gradient-to-br ${config.bg} rounded-2xl border border-garden-200 p-5 overflow-hidden`}
    >
      {/* Floating decorations */}
      {tier > 0 && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
          {config.decorations.map((d, i) => (
            <span
              key={i}
              className="absolute text-lg animate-float opacity-50"
              style={{
                left:             `${10 + (i * 73) % 80}%`,
                top:              `${5  + (i * 37) % 60}%`,
                animationDelay:   `${i * 0.7}s`,
                animationDuration:`${3 + (i % 3)}s`,
              }}
            >
              {d}
            </span>
          ))}
        </div>
      )}

      {/* Content */}
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">{config.emoji}</span>
            <h3 className="font-bold text-garden-900 text-lg">{config.label}</h3>
          </div>
          <p className="text-sm text-garden-700 max-w-sm">{config.desc}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-2xl font-extrabold text-garden-700">{unlockedCount}</p>
          <p className="text-xs text-garden-600 font-medium">plants unlocked</p>
          <p className="text-sm font-bold text-yellow-600 mt-1">
            {matureCount} <span className="font-normal text-xs text-gray-500">mature</span>
          </p>
        </div>
      </div>
    </div>
  );
}
