import { NextRequest } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthUserFromRequest } from "@/lib/auth";
import { ProfileUpdateSchema } from "@/lib/validations";
import { ok, unauthorized, zodError, serverError } from "@/lib/api";

/**
 * PATCH /api/profile
 * Update the authenticated user's display name and / or avatar colour.
 */
export async function PATCH(req: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const body = await req.json();
    const data = ProfileUpdateSchema.parse(body);

    // Build only the fields that were actually sent
    const updates: { name?: string; avatarColour?: string } = {};
    if (data.name        !== undefined) updates.name         = data.name;
    if (data.avatarColour !== undefined) updates.avatarColour = data.avatarColour;

    if (Object.keys(updates).length === 0) {
      // Nothing to change — return current user unchanged
      const user = await prisma.user.findUnique({
        where:  { id: authUser.sub },
        select: { id: true, name: true, email: true, avatarColour: true, totalXP: true, createdAt: true },
      });
      return ok({ user });
    }

    const user = await prisma.user.update({
      where:  { id: authUser.sub },
      data:   updates,
      select: { id: true, name: true, email: true, avatarColour: true, totalXP: true, createdAt: true },
    });

    return ok({ user });
  } catch (err) {
    if (err instanceof ZodError) return zodError(err);
    console.error("[PATCH /api/profile]", err);
    return serverError();
  }
}
