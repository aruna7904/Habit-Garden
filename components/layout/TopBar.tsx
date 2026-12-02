"use client";

import { Bell } from "lucide-react";

interface TopBarProps {
  userName: string;
  userLevel: number;
  totalXP: number;
  avatarColour: string;
}

export default function TopBar({ userName, userLevel, totalXP, avatarColour }: TopBarProps) {
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const initials = userName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
  const xpToNextLevel = 100 - (totalXP % 100);

  return (
    <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-sm border-b border-garden-100 px-6 py-3">
      <div className="flex items-center justify-between gap-4">
        {/* Date — spacer on mobile to clear the hamburger */}
        <div className="pl-10 lg:pl-0">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Today</p>
          <p className="text-sm font-semibold text-garden-800">{today}</p>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* XP + Level pill */}
          <div className="hidden sm:flex items-center gap-2 bg-garden-50 border border-garden-200 rounded-xl px-3 py-1.5">
            <span className="text-sm font-bold text-garden-700">Lv {userLevel}</span>
            <div className="w-16 h-1.5 bg-garden-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-garden-500 rounded-full transition-all duration-500"
                style={{ width: `${100 - xpToNextLevel}%` }}
              />
            </div>
            <span className="text-xs text-gray-500">{totalXP} XP</span>
          </div>

          {/* Notification bell — decorative for now */}
          <button
            className="relative w-9 h-9 flex items-center justify-center rounded-xl text-gray-500 hover:bg-garden-50 hover:text-garden-600 transition-colors"
            aria-label="Notifications"
          >
            <Bell size={18} />
          </button>

          {/* Avatar */}
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
            style={{ backgroundColor: avatarColour }}
            title={userName}
          >
            {initials}
          </div>
        </div>
      </div>
    </header>
  );
}
