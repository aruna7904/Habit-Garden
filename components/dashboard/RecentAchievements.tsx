import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface Achievement {
  id:          string;
  name:        string;
  icon:        string;
  description: string;
  earnedAt:    string;
}

interface RecentAchievementsProps {
  achievements: Achievement[];
}

export default function RecentAchievements({ achievements }: RecentAchievementsProps) {
  if (achievements.length === 0) {
    return (
      <div className="text-center py-6">
        <div className="text-4xl mb-2">🏆</div>
        <p className="text-gray-400 text-sm">Complete habits to earn your first badge!</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {achievements.map((ach) => (
        <div key={ach.id} className="flex items-center gap-3 p-3 bg-gradient-to-r from-yellow-50 to-amber-50 border border-yellow-100 rounded-xl">
          <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center text-xl flex-shrink-0">
            {ach.icon}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-800">{ach.name}</p>
            <p className="text-xs text-gray-500 truncate">{ach.description}</p>
          </div>
          <span className="text-xs text-gray-400 flex-shrink-0">
            {new Date(ach.earnedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        </div>
      ))}
      <Link
        href="/achievements"
        className="flex items-center justify-center gap-1.5 text-sm text-garden-600 font-medium hover:text-garden-800 transition-colors"
      >
        All achievements <ArrowRight size={14} />
      </Link>
    </div>
  );
}
