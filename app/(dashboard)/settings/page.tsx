import { redirect } from "next/navigation";
import { getAuthUserFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SettingsForm from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const authUser = await getAuthUserFromCookies();
  if (!authUser) redirect("/login");

  const user = await prisma.user.findUnique({
    where:  { id: authUser.sub },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  if (!user) redirect("/login");

  return (
    <SettingsForm
      user={{
        id:        user.id,
        name:      user.name,
        email:     user.email,
        createdAt: user.createdAt.toISOString(),
      }}
    />
  );
}
