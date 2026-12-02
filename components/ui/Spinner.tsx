import { Loader2 } from "lucide-react";

interface SpinnerProps {
  size?: number;
  className?: string;
  label?: string;
}

export default function Spinner({ size = 24, className = "", label = "Loading…" }: SpinnerProps) {
  return (
    <div role="status" aria-label={label} className={`flex items-center justify-center ${className}`}>
      <Loader2 size={size} className="animate-spin text-garden-500" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
