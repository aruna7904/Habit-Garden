import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUserFromRequest } from "@/lib/auth";
import { ok, unauthorized, serverError } from "@/lib/api";

export async function GET(req: NextRequest) {
  try {
    // ── 1. Verify token ──────────────────────────────────────────────────────
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    // ── 2. Fetch fresh user data ─────────────────────────────────────────────
    const user = await prisma.user.findUnique({
      where: { id: authUser.sub },
      select: {
        id: true,
        name: true,
        email: true,
        avatarColour: true,
        totalXP: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { habits: true },
        },
      },
    });

    if (!user) return unauthorized("User not found");

    return ok({
      user: {
        ...user,
        level: Math.floor(user.totalXP / 100) + 1,
        habitCount: user._count.habits,
      },
    });
  } catch (err) {
    console.error("[GET /api/auth/me]", err);
    return serverError();
  }
}
