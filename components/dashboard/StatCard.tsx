"use client";

import { useEffect, useState } from "react";

interface StatCardProps {
  label:    string;
  value:    number | string;
  icon:     string;
  colour:   "green" | "yellow" | "blue" | "orange" | "purple" | "pink";
  suffix?:  string;
  animate?: boolean;
}

const colourMap: Record<StatCardProps["colour"], { bg: string; text: string; icon: string }> = {
  green:  { bg: "bg-garden-50",  text: "text-garden-700",  icon: "bg-garden-100" },
  yellow: { bg: "bg-yellow-50",  text: "text-yellow-700",  icon: "bg-yellow-100" },
  blue:   { bg: "bg-blue-50",    text: "text-blue-700",    icon: "bg-blue-100"   },
  orange: { bg: "bg-orange-50",  text: "text-orange-700",  icon: "bg-orange-100" },
  purple: { bg: "bg-purple-50",  text: "text-purple-700",  icon: "bg-purple-100" },
  pink:   { bg: "bg-pink-50",    text: "text-pink-700",    icon: "bg-pink-100"   },
};

export default function StatCard({ label, value, icon, colour, suffix, animate = true }: StatCardProps) {
  const [displayed, setDisplayed] = useState<number | string>(
    typeof value === "number" && animate ? 0 : value
  );

  useEffect(() => {
    if (!animate || typeof value !== "number") { setDisplayed(value); return; }
    const target   = value as number;
    const duration = 600;
    const steps    = 30;
    const stepVal  = target / steps;
    let   current  = 0;
    const timer    = setInterval(() => {
      current += stepVal;
      if (current >= target) { setDisplayed(target); clearInterval(timer); }
      else                   { setDisplayed(Math.round(current)); }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [value, animate]);

  const c = colourMap[colour];

  return (
    <div className={`${c.bg} rounded-2xl border border-white/60 p-5 flex items-start gap-4 shadow-sm`}>
      <div className={`${c.icon} w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0`}>
        {icon}
      </div>
      <div>
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
        <p className={`text-3xl font-extrabold ${c.text} leading-tight mt-0.5`}>
          {displayed}{suffix && <span className="text-lg font-semibold ml-0.5">{suffix}</span>}
        </p>
      </div>
    </div>
  );
}
