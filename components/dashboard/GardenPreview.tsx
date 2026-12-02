import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface PreviewPlant {
  id:    string;
  name:  string;
  emoji: string;
  stage: string;
}

const stageLabel: Record<string, string> = {
  Seed:   "Seed",
  Sprout: "Sprout",
  Young:  "Young",
  Mature: "Mature 🌟",
};

const stageBg: Record<string, string> = {
  Seed:   "bg-amber-50  border-amber-100",
  Sprout: "bg-green-50  border-green-100",
  Young:  "bg-garden-50 border-garden-100",
  Mature: "bg-yellow-50 border-yellow-200",
};

interface GardenPreviewProps {
  plants: PreviewPlant[];
}

export default function GardenPreview({ plants }: GardenPreviewProps) {
  if (plants.length === 0) {
    return (
      <div className="text-center py-6">
        <div className="text-4xl mb-2">🌍</div>
        <p className="text-gray-400 text-sm">Complete habits to unlock your first plant!</p>
        <Link href="/garden" className="text-garden-600 text-sm font-medium hover:underline mt-1 inline-block">
          Visit garden →
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {plants.map((plant) => (
          <div
            key={plant.id}
            className={`${stageBg[plant.stage] ?? "bg-gray-50 border-gray-100"} border rounded-xl p-3 flex flex-col items-center gap-1`}
          >
            <span className="text-3xl">{plant.emoji}</span>
            <p className="text-xs font-semibold text-gray-700 text-center truncate w-full text-center">
              {plant.name}
            </p>
            <span className="text-xs text-gray-400">{stageLabel[plant.stage] ?? plant.stage}</span>
          </div>
        ))}
      </div>
      <Link
        href="/garden"
        className="flex items-center justify-center gap-1.5 text-sm text-garden-600 font-medium hover:text-garden-800 transition-colors"
      >
        View full garden <ArrowRight size={14} />
      </Link>
    </div>
  );
}
