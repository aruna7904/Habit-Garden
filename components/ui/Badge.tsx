type Variant = "green" | "blue" | "yellow" | "red" | "purple" | "gray" | "orange";

interface BadgeProps {
  children:  React.ReactNode;
  variant?:  Variant;
  size?:     "sm" | "md";
  className?: string;
}

const variantClasses: Record<Variant, string> = {
  green:  "bg-garden-100 text-garden-700",
  blue:   "bg-blue-50   text-blue-700",
  yellow: "bg-yellow-50 text-yellow-700",
  red:    "bg-red-50    text-red-600",
  purple: "bg-purple-50 text-purple-700",
  gray:   "bg-gray-100  text-gray-600",
  orange: "bg-orange-50 text-orange-600",
};

const sizeClasses = {
  sm: "px-2    py-0.5 text-[10px]",
  md: "px-2.5  py-0.5 text-xs",
};

export default function Badge({ children, variant = "green", size = "md", className = "" }: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1 rounded-full font-medium",
        variantClasses[variant],
        sizeClasses[size],
        className,
      ].join(" ")}
    >
      {children}
    </span>
  );
}
