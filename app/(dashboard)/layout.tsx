import { redirect } from "next/navigation";
import { getAuthUserFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Sidebar     from "@/components/layout/Sidebar";
import TopBar      from "@/components/layout/TopBar";
import MainContent from "@/components/layout/MainContent";
import MobileNav   from "@/components/layout/MobileNav";
import { SidebarProvider } from "@/components/layout/SidebarContext";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // ── Auth guard ──────────────────────────────────────────────────────────────
  const authUser = await getAuthUserFromCookies();
  if (!authUser) redirect("/login");

  // ── Fetch fresh user data for the shell ─────────────────────────────────────
  const user = await prisma.user.findUnique({
    where: { id: authUser.sub },
    select: {
      id:           true,
      name:         true,
      email:        true,
      avatarColour: true,
      totalXP:      true,
    },
  });

  if (!user) redirect("/login");

  const level = Math.floor(user.totalXP / 100) + 1;

  return (
    <SidebarProvider>
      <div className="min-h-screen bg-garden-50">
        {/* Sidebar — fixed left panel with collapse/mobile drawer support */}
        <Sidebar
          userName={user.name}
          userLevel={level}
          totalXP={user.totalXP}
          avatarColour={user.avatarColour}
        />

        {/* Main area — dynamically offsets when sidebar collapses */}
        <MainContent>
          <TopBar
            userName={user.name}
            userLevel={level}
            totalXP={user.totalXP}
            avatarColour={user.avatarColour}
          />
          <main className="flex-1 p-6 pb-24 lg:pb-6">
            {children}
          </main>
        </MainContent>
        {/* Mobile bottom navigation */}
        <MobileNav />
      </div>
    </SidebarProvider>
  );
}
