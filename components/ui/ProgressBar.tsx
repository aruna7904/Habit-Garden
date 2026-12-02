"use client";

import { motion } from "framer-motion";

interface ProgressBarProps {
  value:      number;   // 0–100
  colour?:    "green" | "yellow" | "blue" | "orange" | "purple";
  height?:    "sm" | "md" | "lg";
  animated?:  boolean;
  showLabel?: boolean;
  className?: string;
}

const colourClasses = {
  green:  "bg-garden-500",
  yellow: "bg-yellow-400",
  blue:   "bg-blue-500",
  orange: "bg-orange-400",
  purple: "bg-purple-500",
};

const heightClasses = {
  sm: "h-1.5",
  md: "h-2.5",
  lg: "h-4",
};

export default function ProgressBar({
  value,
  colour    = "green",
  height    = "md",
  animated  = true,
  showLabel = false,
  className = "",
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className={`flex-1 bg-gray-100 rounded-full overflow-hidden ${heightClasses[height]}`}>
        {animated ? (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${clamped}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className={`h-full ${colourClasses[colour]} rounded-full`}
          />
        ) : (
          <div
            className={`h-full ${colourClasses[colour]} rounded-full transition-all duration-500`}
            style={{ width: `${clamped}%` }}
          />
        )}
      </div>
      {showLabel && (
        <span className="text-xs font-semibold text-gray-500 w-10 text-right">
          {clamped}%
        </span>
      )}
    </div>
  );
}
