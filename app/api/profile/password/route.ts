import { NextRequest } from "next/server";
import { ZodError } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getAuthUserFromRequest } from "@/lib/auth";
import { PasswordChangeSchema } from "@/lib/validations";
import { ok, unauthorized, badRequest, zodError, serverError } from "@/lib/api";

/**
 * PATCH /api/profile/password
 * Change the authenticated user's password.
 * Requires the current password to verify identity.
 */
export async function PATCH(req: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const body = await req.json();
    const data = PasswordChangeSchema.parse(body);

    // Fetch current hash
    const user = await prisma.user.findUnique({
      where:  { id: authUser.sub },
      select: { passwordHash: true },
    });
    if (!user) return unauthorized();

    // Verify current password
    const valid = await bcrypt.compare(data.currentPassword, user.passwordHash);
    if (!valid) {
      return badRequest("Current password is incorrect");
    }

    // Hash new password and update
    const newHash = await bcrypt.hash(data.newPassword, 12);
    await prisma.user.update({
      where: { id: authUser.sub },
      data:  { passwordHash: newHash },
    });

    return ok({ message: "Password updated successfully" });
  } catch (err) {
    if (err instanceof ZodError) return zodError(err);
    console.error("[PATCH /api/profile/password]", err);
    return serverError();
  }
}
