"use client";

interface DayData {
  date:  string;
  label: string;
  count: number;
}

interface WeeklyChartProps {
  data:      DayData[];
  maxCount?: number;
}

export default function WeeklyChart({ data, maxCount }: WeeklyChartProps) {
  const max = maxCount ?? Math.max(...data.map((d) => d.count), 1);

  const today = new Date().toISOString().split("T")[0];

  if (data.every((d) => d.count === 0)) {
    return (
      <div className="flex flex-col items-center justify-center h-32 text-center">
        <div className="text-3xl mb-1">📈</div>
        <p className="text-xs text-gray-400">Complete habits to see your weekly trend</p>
      </div>
    );
  }

  return (
    <div className="flex items-end justify-between gap-1.5 h-28 px-1" role="img" aria-label="Weekly completion chart">
      {data.map((day) => {
        const heightPct = max > 0 ? (day.count / max) * 100 : 0;
        const isToday   = day.date === today;

        return (
          <div key={day.date} className="flex flex-col items-center gap-1 flex-1">
            {/* Count label */}
            <span className="text-xs font-semibold text-garden-700 h-4">
              {day.count > 0 ? day.count : ""}
            </span>
            {/* Bar */}
            <div className="w-full flex items-end" style={{ height: "72px" }}>
              <div
                className={[
                  "w-full rounded-t-lg transition-all duration-700",
                  isToday  ? "bg-garden-500" : "bg-garden-200",
                  day.count === 0 ? "opacity-30" : "",
                ].join(" ")}
                style={{ height: `${Math.max(heightPct, day.count > 0 ? 8 : 0)}%` }}
                title={`${day.label}: ${day.count} completions`}
              />
            </div>
            {/* Day label */}
            <span className={`text-xs font-medium ${isToday ? "text-garden-600 font-bold" : "text-gray-400"}`}>
              {day.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
