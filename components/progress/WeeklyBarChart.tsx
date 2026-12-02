"use client";

import { motion } from "framer-motion";
import { Trophy } from "lucide-react";

export interface WeeklyDay {
  date:    string;
  label:   string;
  count:   number;
  perfect: boolean;
}

interface WeeklyBarChartProps {
  days: WeeklyDay[];
  bestDay?: { label: string; count: number };
  dailyAverage?: number;
  totalCompletions?: number;
}

export default function WeeklyBarChart({
  days,
  bestDay,
  dailyAverage,
  totalCompletions,
}: WeeklyBarChartProps) {
  const max    = Math.max(...days.map((d) => d.count), 1);
  const today  = new Date().toISOString().split("T")[0];

  const allZero = days.every((d) => d.count === 0);

  return (
    <div className="space-y-4">
      {/* Legend / summary chips */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {typeof totalCompletions === "number" && (
          <span className="bg-garden-50 text-garden-700 font-semibold px-2.5 py-1 rounded-full">
            {totalCompletions} completions
          </span>
        )}
        {typeof dailyAverage === "number" && (
          <span className="bg-blue-50 text-blue-600 font-semibold px-2.5 py-1 rounded-full">
            avg {dailyAverage}/day
          </span>
        )}
        {bestDay && bestDay.count > 0 && (
          <span className="bg-yellow-50 text-yellow-700 font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
            <Trophy size={11} /> best: {bestDay.label} ({bestDay.count})
          </span>
        )}
      </div>

      {allZero ? (
        <div className="flex flex-col items-center justify-center h-40 text-center">
          <div className="text-4xl mb-2">📈</div>
          <p className="text-sm text-gray-400">
            No completions this week yet — check off a habit to start your chart!
          </p>
        </div>
      ) : (
        <div className="flex items-end justify-between gap-2 sm:gap-3 h-48 px-1" role="img" aria-label="Weekly completion bar chart">
          {days.map((day, i) => {
            const heightPct = (day.count / max) * 100;
            const isToday   = day.date === today;

            return (
              <div key={day.date} className="flex flex-col items-center gap-1.5 flex-1 h-full">
                {/* Count label */}
                <span className={`text-sm font-bold h-5 ${isToday ? "text-garden-600" : "text-garden-700"}`}>
                  {day.count > 0 ? day.count : ""}
                </span>

                {/* Bar */}
                <div className="flex-1 w-full flex items-end">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max(heightPct, day.count > 0 ? 6 : 2)}%` }}
                    transition={{ delay: i * 0.06, duration: 0.5, ease: "easeOut" }}
                    className={[
                      "w-full rounded-t-lg relative",
                      day.perfect
                        ? "bg-gradient-to-t from-garden-500 to-garden-300"
                        : day.count > 0
                          ? isToday ? "bg-garden-500" : "bg-garden-300"
                          : "bg-gray-100",
                    ].join(" ")}
                    title={`${day.label}: ${day.count} completions${day.perfect ? " — perfect day!" : ""}`}
                  >
                    {/* Perfect-day star */}
                    {day.perfect && (
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs">⭐</span>
                    )}
                  </motion.div>
                </div>

                {/* Day label */}
                <span className={`text-xs font-medium ${isToday ? "text-garden-600 font-bold" : "text-gray-400"}`}>
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-gray-400">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-garden-500 inline-block" /> Today
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-garden-300 inline-block" /> Earlier this week
        </span>
        <span className="flex items-center gap-1.5">
          ⭐ Perfect day (100%)
        </span>
      </div>
    </div>
  );
}
