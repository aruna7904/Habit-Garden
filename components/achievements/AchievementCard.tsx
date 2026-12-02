"use client";

import { motion } from "framer-motion";
import { Lock, CheckCircle2 } from "lucide-react";

export interface AchievementData {
  id:          string;
  slug:        string;
  name:        string;
  description: string;
  icon:        string;
  condition:   string;
  earned:      boolean;
  earnedAt:    string | null;
}

interface AchievementCardProps {
  achievement: AchievementData;
  index:       number;
}

export default function AchievementCard({ achievement: a, index }: AchievementCardProps) {
  const isEarned = a.earned;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3 }}
      className={[
        "relative rounded-2xl border p-5 flex items-start gap-4 transition-shadow",
        isEarned
          ? "bg-gradient-to-br from-yellow-50 via-amber-50 to-white border-yellow-200 shadow-sm shadow-yellow-100"
          : "bg-gray-50 border-gray-200 opacity-70",
      ].join(" ")}
    >
      {/* Icon circle */}
      <div
        className={[
          "w-14 h-14 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0 shadow-sm",
          isEarned ? "bg-yellow-100 ring-2 ring-yellow-300/50" : "bg-gray-100 grayscale",
        ].join(" ")}
      >
        {isEarned ? a.icon : <Lock size={22} className="text-gray-400" />}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className={`font-bold text-sm ${isEarned ? "text-gray-800" : "text-gray-500"}`}>
              {a.name}
            </h3>
            <p className={`text-xs mt-0.5 ${isEarned ? "text-gray-600" : "text-gray-400"}`}>
              {isEarned ? a.description : a.condition}
            </p>
          </div>
          {isEarned && (
            <CheckCircle2 size={18} className="text-garden-500 flex-shrink-0 mt-0.5" />
          )}
        </div>

        {/* Earned date */}
        {isEarned && a.earnedAt && (
          <p className="text-[11px] text-amber-600 font-medium mt-2 flex items-center gap-1">
            🏆 Earned{" "}
            {new Date(a.earnedAt).toLocaleDateString("en-US", {
              year:  "numeric",
              month: "short",
              day:   "numeric",
            })}
          </p>
        )}

        {/* Not-yet-earned hint */}
        {!isEarned && (
          <p className="text-[11px] text-gray-400 mt-2 italic">
            Not earned yet — {a.condition.toLowerCase()}.
          </p>
        )}
      </div>

      {/* Earned glow effect */}
      {isEarned && (
        <div className="absolute inset-0 rounded-2xl pointer-events-none ring-1 ring-yellow-200/80" />
      )}
    </motion.div>
  );
}
