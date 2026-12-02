import { z } from "zod";

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const RegisterSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name must be under 50 characters")
    .trim(),
  email: z
    .string()
    .email("Please enter a valid email address")
    .toLowerCase()
    .trim(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password must be under 100 characters"),
});

export const LoginSchema = z.object({
  email: z
    .string()
    .email("Please enter a valid email address")
    .toLowerCase()
    .trim(),
  password: z.string().min(1, "Password is required"),
});

// ─── Habits ───────────────────────────────────────────────────────────────────

const CategoryEnum = z.enum([
  "Health",
  "Fitness",
  "Learning",
  "Mindfulness",
  "Productivity",
  "Other",
]);

const FrequencyEnum = z.enum(["Daily", "Weekly"]);

export const HabitSchema = z.object({
  name: z
    .string()
    .min(1, "Habit name is required")
    .max(100, "Habit name must be under 100 characters")
    .trim(),
  description: z
    .string()
    .max(500, "Description must be under 500 characters")
    .trim()
    .optional(),
  category: CategoryEnum.default("Other"),
  frequency: FrequencyEnum.default("Daily"),
  dailyGoal: z
    .number()
    .int("Daily goal must be a whole number")
    .min(1, "Daily goal must be at least 1")
    .max(100, "Daily goal must be under 100")
    .default(1),
});

export const HabitUpdateSchema = HabitSchema.partial();

// ─── Profile ──────────────────────────────────────────────────────────────────

export const ProfileUpdateSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name must be under 50 characters")
    .trim()
    .optional(),
  avatarColour: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Avatar colour must be a valid hex colour")
    .optional(),
});

export const PasswordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(100, "Password must be under 100 characters"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

// ─── Inferred types ───────────────────────────────────────────────────────────

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type HabitInput = z.infer<typeof HabitSchema>;
export type HabitUpdateInput = z.infer<typeof HabitUpdateSchema>;
export type ProfileUpdateInput = z.infer<typeof ProfileUpdateSchema>;
export type PasswordChangeInput = z.infer<typeof PasswordChangeSchema>;
