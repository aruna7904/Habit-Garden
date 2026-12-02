"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, CheckSquare, Sprout, BarChart2, Trophy } from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard",    label: "Home",    icon: <LayoutDashboard size={22} /> },
  { href: "/habits",       label: "Habits",  icon: <CheckSquare     size={22} /> },
  { href: "/garden",       label: "Garden",  icon: <Sprout          size={22} /> },
  { href: "/progress",     label: "Progress",icon: <BarChart2       size={22} /> },
  { href: "/achievements", label: "Awards",  icon: <Trophy          size={22} /> },
];

export default function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-garden-100 safe-area-pb">
      <div className="flex items-center justify-around px-2 py-2">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-colors",
                active ? "text-garden-600" : "text-gray-400 hover:text-garden-500",
              ].join(" ")}
              aria-current={active ? "page" : undefined}
            >
              {item.icon}
              <span className={`text-[10px] font-medium ${active ? "text-garden-600" : ""}`}>
                {item.label}
              </span>
              {active && (
                <span className="w-1 h-1 bg-garden-500 rounded-full" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
