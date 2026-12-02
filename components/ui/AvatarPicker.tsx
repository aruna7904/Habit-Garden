"use client";

const PRESET_COLOURS = [
  "#4ade80", // garden green (default)
  "#22c55e",
  "#3b82f6", // blue
  "#8b5cf6", // purple
  "#f59e0b", // amber
  "#ef4444", // red
  "#ec4899", // pink
  "#14b8a6", // teal
  "#f97316", // orange
  "#64748b", // slate
];

interface AvatarPickerProps {
  initials:      string;
  value:         string;
  onChange:      (colour: string) => void;
  disabled?:     boolean;
}

export default function AvatarPicker({ initials, value, onChange, disabled }: AvatarPickerProps) {
  return (
    <div className="space-y-3">
      {/* Large avatar preview */}
      <div className="flex items-center gap-4">
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-md transition-all duration-200"
          style={{ backgroundColor: value }}
        >
          {initials}
        </div>
        <div>
          <p className="text-sm font-medium text-gray-700">Avatar Colour</p>
          <p className="text-xs text-gray-400">Pick a colour that represents you</p>
        </div>
      </div>

      {/* Colour swatches */}
      <div className="flex flex-wrap gap-2.5">
        {PRESET_COLOURS.map((colour) => (
          <button
            key={colour}
            type="button"
            onClick={() => onChange(colour)}
            disabled={disabled}
            className={[
              "w-9 h-9 rounded-full border-2 transition-all duration-150",
              value === colour
                ? "border-gray-800 scale-110 shadow-md"
                : "border-transparent hover:scale-105 hover:border-gray-400",
            ].join(" ")}
            style={{ backgroundColor: colour }}
            aria-label={`Select colour ${colour}`}
            aria-pressed={value === colour}
          />
        ))}
      </div>

      {/* Custom hex input */}
      <div className="flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-lg border-2 border-gray-200 flex-shrink-0"
          style={{ backgroundColor: value }}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => {
            const v = e.target.value;
            if (/^#[0-9a-fA-F]{0,6}$/.test(v)) onChange(v);
          }}
          placeholder="#4ade80"
          maxLength={7}
          disabled={disabled}
          className="w-28 border border-gray-200 rounded-xl px-3 py-1.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-garden-400"
        />
        <span className="text-xs text-gray-400">Custom hex</span>
      </div>
    </div>
  );
}
