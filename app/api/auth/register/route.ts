import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signToken, buildSetCookieHeader } from "@/lib/auth";
import { RegisterSchema } from "@/lib/validations";
import { created, conflict, zodError, serverError } from "@/lib/api";
import { ZodError } from "zod";

export async function POST(req: NextRequest) {
  try {
    // ── 1. Parse and validate body ───────────────────────────────────────────
    const body = await req.json();
    const data = RegisterSchema.parse(body);

    // ── 2. Check email uniqueness ────────────────────────────────────────────
    const existing = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (existing) {
      return conflict("An account with that email already exists");
    }

    // ── 3. Hash password ─────────────────────────────────────────────────────
    const passwordHash = await bcrypt.hash(data.password, 12);

    // ── 4. Create user ───────────────────────────────────────────────────────
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarColour: true,
        totalXP: true,
        createdAt: true,
      },
    });

    // ── 5. Sign JWT and set cookie ───────────────────────────────────────────
    const token = await signToken({ sub: user.id, email: user.email, name: user.name });

    const response = created({ user });
    response.headers.set("Set-Cookie", buildSetCookieHeader(token));
    return response;
  } catch (err) {
    if (err instanceof ZodError) return zodError(err);
    console.error("[POST /api/auth/register]", err);
    return serverError();
  }
}
