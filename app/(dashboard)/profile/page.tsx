import { redirect } from "next/navigation";
import { getAuthUserFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeLevel } from "@/lib/xp";
import ProfileForm from "./ProfileForm";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const authUser = await getAuthUserFromCookies();
  if (!authUser) redirect("/login");

  const user = await prisma.user.findUnique({
    where:  { id: authUser.sub },
    select: {
      id:           true,
      name:         true,
      email:        true,
      avatarColour: true,
      totalXP:      true,
      createdAt:    true,
      _count: {
        select: {
          habits:          true,
          completions:     true,
          userAchievements:true,
        },
      },
    },
  });

  if (!user) redirect("/login");

  const level = computeLevel(user.totalXP);

  return (
    <ProfileForm
      user={{
        id:           user.id,
        name:         user.name,
        email:        user.email,
        avatarColour: user.avatarColour,
        totalXP:      user.totalXP,
        level,
        createdAt:    user.createdAt.toISOString(),
        habitCount:   user._count.habits,
        completionCount: user._count.completions,
        achievementCount: user._count.userAchievements,
      }}
    />
  );
}
