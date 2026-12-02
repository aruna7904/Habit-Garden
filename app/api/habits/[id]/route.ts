import { NextRequest } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthUserFromRequest } from "@/lib/auth";
import { HabitUpdateSchema } from "@/lib/validations";
import { ok, unauthorized, forbidden, notFound, zodError, serverError } from "@/lib/api";

// ─── Shared ownership check ───────────────────────────────────────────────────

async function getOwnedHabit(habitId: string, userId: string) {
  const habit = await prisma.habit.findUnique({
    where: { id: habitId },
    select: { id: true, userId: true, isActive: true },
  });
  if (!habit || !habit.isActive)      return { habit: null, error: notFound("Habit not found") };
  if (habit.userId !== userId)        return { habit: null, error: forbidden() };
  return { habit, error: null };
}

// ─── GET /api/habits/[id] ─────────────────────────────────────────────────────

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const { id } = await params;
    const { habit: owned, error } = await getOwnedHabit(id, authUser.sub);
    if (error) return error;

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const habit = await prisma.habit.findUnique({
      where: { id: owned!.id },
      include: {
        streak:      true,
        completions: {
          where:   { completedOn: today },
          select:  { id: true },
        },
        _count: {
          select: { completions: true },
        },
      },
    });

    if (!habit) return notFound("Habit not found");

    return ok({
      habit: {
        ...habit,
        completedToday:   habit.completions.length > 0,
        currentStreak:    habit.streak?.currentStreak ?? 0,
        longestStreak:    habit.streak?.longestStreak ?? 0,
        totalCompletions: habit._count.completions,
      },
    });
  } catch (err) {
    console.error("[GET /api/habits/[id]]", err);
    return serverError();
  }
}

// ─── PATCH /api/habits/[id] ───────────────────────────────────────────────────

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const { id } = await params;
    const { habit: owned, error } = await getOwnedHabit(id, authUser.sub);
    if (error) return error;

    const body = await req.json();
    const data = HabitUpdateSchema.parse(body);

    const updated = await prisma.habit.update({
      where: { id: owned!.id },
      data: {
        ...(data.name        !== undefined && { name:        data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.category    !== undefined && { category:    data.category }),
        ...(data.frequency   !== undefined && { frequency:   data.frequency }),
        ...(data.dailyGoal   !== undefined && { dailyGoal:   data.dailyGoal }),
      },
    });

    return ok({ habit: updated });
  } catch (err) {
    if (err instanceof ZodError) return zodError(err);
    console.error("[PATCH /api/habits/[id]]", err);
    return serverError();
  }
}

// ─── DELETE /api/habits/[id] ──────────────────────────────────────────────────

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) return unauthorized();

    const { id } = await params;
    const { habit: owned, error } = await getOwnedHabit(id, authUser.sub);
    if (error) return error;

    // Hard delete — cascades to HabitCompletion and UserStreak via schema
    await prisma.habit.delete({ where: { id: owned!.id } });

    return ok({ message: "Habit deleted successfully" });
  } catch (err) {
    console.error("[DELETE /api/habits/[id]]", err);
    return serverError();
  }
}
