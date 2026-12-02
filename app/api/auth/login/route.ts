import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signToken, buildSetCookieHeader } from "@/lib/auth";
import { LoginSchema } from "@/lib/validations";
import { ok, unauthorized, zodError, serverError } from "@/lib/api";
import { ZodError } from "zod";

export async function POST(req: NextRequest) {
  try {
    // ── 1. Parse and validate body ───────────────────────────────────────────
    const body = await req.json();
    const data = LoginSchema.parse(body);

    // ── 2. Look up user ──────────────────────────────────────────────────────
    const user = await prisma.user.findUnique({
      where: { email: data.email },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        avatarColour: true,
        totalXP: true,
        createdAt: true,
      },
    });

    // Deliberately vague message to prevent user enumeration
    if (!user) {
      return unauthorized("Invalid email or password");
    }

    // ── 3. Verify password ───────────────────────────────────────────────────
    const passwordMatch = await bcrypt.compare(data.password, user.passwordHash);
    if (!passwordMatch) {
      return unauthorized("Invalid email or password");
    }

    // ── 4. Sign JWT and set cookie ───────────────────────────────────────────
    const token = await signToken({ sub: user.id, email: user.email, name: user.name });

    // Strip the hash before returning
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash: _hash, ...safeUser } = user;

    const response = ok({ user: safeUser });
    response.headers.set("Set-Cookie", buildSetCookieHeader(token));
    return response;
  } catch (err) {
    if (err instanceof ZodError) return zodError(err);
    console.error("[POST /api/auth/login]", err);
    return serverError();
  }
}
