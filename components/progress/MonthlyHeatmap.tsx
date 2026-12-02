"use client";

import { motion } from "framer-motion";

export interface HeatmapDay {
  date:    string;
  count:   number;
  perfect: boolean;
}

interface MonthlyHeatmapProps {
  days:         HeatmapDay[];
  maxCount:     number;
  activeDays?:  number;
  perfectDays?: number;
}

/** Map a day's count to an intensity tier (0–4) */
function intensity(count: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (count === 0 || max === 0) return 0;
  const ratio = count / max;
  if (ratio > 0.75) return 4;
  if (ratio > 0.5)  return 3;
  if (ratio > 0.25) return 2;
  return 1;
}

const intensityClasses = [
  "bg-gray-100",                              // 0 — no activity
  "bg-garden-100",                            // 1
  "bg-garden-200",                            // 2
  "bg-garden-300",                            // 3
  "bg-garden-500",                            // 4
];

export default function MonthlyHeatmap({
  days,
  maxCount,
  activeDays = 0,
  perfectDays = 0,
}: MonthlyHeatmapProps) {
  const todayStr  = new Date().toISOString().split("T")[0];
  const allEmpty = days.every((d) => d.count === 0);

  return (
    <div className="space-y-4">
      {/* Summary chips */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="bg-garden-50 text-garden-700 font-semibold px-2.5 py-1 rounded-full">
          {activeDays} active days
        </span>
        <span className="bg-yellow-50 text-yellow-700 font-semibold px-2.5 py-1 rounded-full">
          {perfectDays} perfect days ⭐
        </span>
      </div>

      {allEmpty ? (
        <div className="flex flex-col items-center justify-center h-40 text-center">
          <div className="text-4xl mb-2">🗓️</div>
          <p className="text-sm text-gray-400">
            Your heatmap will light up as you complete habits — 30 days of history at a glance.
          </p>
        </div>
      ) : (
        <>
          {/* Heatmap grid: 30 cells, 7 per row + weekday labels */}
          <div className="space-y-1.5" role="img" aria-label="30-day completion heatmap">
            <div className="grid grid-cols-7 gap-1.5">
              {days.map((day, i) => {
                const lvl  = intensity(day.count, maxCount);
                const isToday = day.date === todayStr;
                return (
                  <motion.div
                    key={day.date}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.015, duration: 0.2 }}
                    className={[
                      "aspect-square rounded-lg flex items-center justify-center relative group cursor-default",
                      intensityClasses[lvl],
                      isToday ? "ring-2 ring-garden-600 ring-offset-1" : "",
                      "transition-transform hover:scale-110",
                    ].join(" ")}
                    title={`${day.date}: ${day.count} completions${day.perfect ? " — perfect!" : ""}`}
                  >
                    {/* Perfect-day dot */}
                    {day.perfect && (
                      <span className="absolute -top-1 -right-1 text-[9px] leading-none">⭐</span>
                    )}
                    {/* Day number */}
                    <span className={`text-[10px] font-semibold ${lvl >= 3 ? "text-white/90" : "text-gray-500"}`}>
                      {new Date(day.date).getUTCDate()}
                    </span>
                  </motion.div>
                );
              })}
            </div>

            {/* Month labels (first / middle / last week) */}
            <div className="flex justify-between text-[10px] text-gray-400 px-0.5">
              <span>{formatDate(days[0]?.date)}</span>
              <span>{formatDate(days[Math.floor(days.length / 2)]?.date)}</span>
              <span>Today</span>
            </div>
          </div>

          {/* Intensity legend */}
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span>Less</span>
            {intensityClasses.map((cls, i) => (
              <span key={i} className={`w-3.5 h-3.5 rounded-sm inline-block ${cls}`} />
            ))}
            <span>More</span>
          </div>
        </>
      )}
    </div>
  );
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
