import { NextRequest } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthUserFromRequest } from "@/lib/auth";
import { HabitSchema } from "@/lib/validations";
import { ok, created, unauthorized, zodError, serverError } from "@/lib/api";

// ─── GET /api/habits ──────────────────────────────────────────────────────────
// Returns all active habits for the authenticated user with today's
// completion status and current streak.

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const userId = authUser.sub;

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const habits = await prisma.habit.findMany({
      where:   { userId, isActive: true },
      orderBy: { createdAt: "asc" },
      select: {
        id:          true,
        name:        true,
        description: true,
        category:    true,
        frequency:   true,
        dailyGoal:   true,
        createdAt:   true,
        updatedAt:   true,
        completions: {
          where:  { completedOn: today },
          select: { id: true },
        },
        streak: {
          select: {
            currentStreak: true,
            longestStreak: true,
            lastStreakDate: true,
          },
        },
        _count: {
          select: { completions: true },
        },
      },
    });

    const result = habits.map((h) => ({
      id:             h.id,
      name:           h.name,
      description:    h.description,
      category:       h.category,
      frequency:      h.frequency,
      dailyGoal:      h.dailyGoal,
      createdAt:      h.createdAt,
      updatedAt:      h.updatedAt,
      completedToday: h.completions.length > 0,
      currentStreak:  h.streak?.currentStreak ?? 0,
      longestStreak:  h.streak?.longestStreak ?? 0,
      totalCompletions: h._count.completions,
    }));

    return ok({ habits: result });
  } catch (err) {
    console.error("[GET /api/habits]", err);
    return serverError();
  }
}

// ─── POST /api/habits ─────────────────────────────────────────────────────────
// Create a new habit and initialize its UserStreak record.

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const body = await req.json();
    const data = HabitSchema.parse(body);

    const habit = await prisma.$transaction(async (tx) => {
      const h = await tx.habit.create({
        data: {
          userId:      authUser.sub,
          name:        data.name,
          description: data.description ?? null,
          category:    data.category,
          frequency:   data.frequency,
          dailyGoal:   data.dailyGoal,
        },
      });

      // Initialize streak record
      await tx.userStreak.create({
        data: {
          userId:  authUser.sub,
          habitId: h.id,
        },
      });

      return h;
    });

    return created({ habit });
  } catch (err) {
    if (err instanceof ZodError) return zodError(err);
    console.error("[POST /api/habits]", err);
    return serverError();
  }
}
