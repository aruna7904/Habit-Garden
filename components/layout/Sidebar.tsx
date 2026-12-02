"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CheckSquare,
  Sprout,
  BarChart2,
  Trophy,
  User,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";
import { useSidebar } from "./SidebarContext";

interface NavItem {
  href:  string;
  label: string;
  icon:  React.ReactNode;
  emoji: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard",    label: "Dashboard",    icon: <LayoutDashboard size={20} />, emoji: "🏠" },
  { href: "/habits",       label: "My Habits",    icon: <CheckSquare     size={20} />, emoji: "✅" },
  { href: "/garden",       label: "Garden",       icon: <Sprout          size={20} />, emoji: "🌿" },
  { href: "/progress",     label: "Progress",     icon: <BarChart2       size={20} />, emoji: "📊" },
  { href: "/achievements", label: "Achievements", icon: <Trophy          size={20} />, emoji: "🏆" },
  { href: "/profile",      label: "Profile",      icon: <User            size={20} />, emoji: "👤" },
  { href: "/settings",     label: "Settings",     icon: <Settings        size={20} />, emoji: "⚙️" },
];

interface SidebarProps {
  userName: string;
  userLevel: number;
  totalXP: number;
  avatarColour: string;
}

export default function Sidebar({ userName, userLevel, totalXP, avatarColour }: SidebarProps) {
  const pathname     = usePathname();
  const router       = useRouter();
  const { collapsed, setCollapsed } = useSidebar();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const initials = userName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  function NavLink({ item }: { item: NavItem }) {
    const active = pathname === item.href || pathname.startsWith(item.href + "/");
    return (
      <Link
        href={item.href}
        title={collapsed ? item.label : undefined}
        className={[
          "flex items-center rounded-xl transition-all duration-150 group relative",
          collapsed ? "px-2 py-2.5 justify-center" : "px-3 py-2.5 gap-3",
          active
            ? "bg-garden-500 text-white shadow-sm shadow-garden-200"
            : "text-gray-600 hover:bg-garden-50 hover:text-garden-700",
        ].join(" ")}
      >
        {/* Active left-bar accent */}
        {active && !collapsed && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-white/60 rounded-r-full" />
        )}
        <span className={active ? "text-white" : "text-gray-500 group-hover:text-garden-600"}>
          {item.icon}
        </span>
        {!collapsed && (
          <span className="text-sm font-medium">{item.label}</span>
        )}
        {/* Tooltip when collapsed */}
        {collapsed && (
          <span className="absolute left-full ml-3 px-2 py-1 bg-gray-800 text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
            {item.label}
          </span>
        )}
      </Link>
    );
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo + collapse toggle */}
      <div className={`flex items-center mb-6 ${collapsed ? "justify-center px-1" : "justify-between px-1"}`}>
        {!collapsed && (
          <Link href="/dashboard" className="flex items-center gap-2 group">
            <span className="text-2xl transition-transform group-hover:scale-110">🌱</span>
            <span className="font-bold text-garden-800 text-lg leading-tight">Habit<br/>Garden</span>
          </Link>
        )}
        {collapsed && <span className="text-2xl">🌱</span>}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-gray-400 hover:bg-garden-100 hover:text-garden-600 transition-colors"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* User info pill */}
      {!collapsed && (
        <div className="bg-garden-50 border border-garden-100 rounded-xl p-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
              style={{ backgroundColor: avatarColour }}
            >
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-garden-900 truncate">{userName}</p>
              <p className="text-xs text-gray-500">Level {userLevel} · {totalXP} XP</p>
            </div>
          </div>
        </div>
      )}
      {collapsed && (
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold mx-auto mb-5 flex-shrink-0"
          style={{ backgroundColor: avatarColour }}
          title={`${userName} · Lv${userLevel}`}
        >
          {initials}
        </div>
      )}

      {/* Nav links */}
      <nav className="flex flex-col gap-1 flex-1">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.href} item={item} />
        ))}
      </nav>

      {/* Logout */}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className={[
            "w-full flex items-center rounded-xl transition-all duration-150 text-gray-500 hover:bg-red-50 hover:text-red-600",
            collapsed ? "px-2 py-2.5 justify-center" : "px-3 py-2.5 gap-3",
          ].join(" ")}
        >
          <LogOut size={20} />
          {!collapsed && <span className="text-sm font-medium">{loggingOut ? "Logging out…" : "Log Out"}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* ── Desktop sidebar ───────────────────────────────────────────────── */}
      <aside
        className={[
          "hidden lg:flex flex-col fixed top-0 left-0 h-screen bg-white border-r border-garden-100 z-30",
          "transition-all duration-300 ease-in-out overflow-hidden",
          collapsed ? "w-16 px-2 py-5" : "w-60 px-4 py-5",
        ].join(" ")}
      >
        <SidebarContent />
      </aside>

      {/* ── Mobile hamburger button ───────────────────────────────────────── */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 w-10 h-10 bg-white border border-garden-200 rounded-xl flex items-center justify-center text-garden-700 shadow-sm"
        onClick={() => setMobileOpen((v) => !v)}
        aria-label="Open navigation menu"
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* ── Mobile drawer overlay ─────────────────────────────────────────── */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/40 z-40"
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
      )}

      {/* ── Mobile drawer ────────────────────────────────────────────────── */}
      <aside
        className={[
          "lg:hidden fixed top-0 left-0 h-screen w-72 bg-white border-r border-garden-100 z-50",
          "px-5 py-5 transition-transform duration-300 ease-in-out",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <SidebarContent />
      </aside>
    </>
  );
}
