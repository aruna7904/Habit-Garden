"use client";

import { useSidebar } from "./SidebarContext";

export default function MainContent({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar();
  return (
    <div
      className={[
        "flex flex-col min-h-screen transition-all duration-300",
        collapsed ? "lg:pl-16" : "lg:pl-60",
      ].join(" ")}
    >
      {children}
    </div>
  );
}
