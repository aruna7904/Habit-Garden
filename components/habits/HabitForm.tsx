"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

export const CATEGORIES = [
  { value: "Health",       emoji: "❤️", label: "Health" },
  { value: "Fitness",      emoji: "💪", label: "Fitness" },
  { value: "Learning",     emoji: "📚", label: "Learning" },
  { value: "Mindfulness",  emoji: "🧘", label: "Mindfulness" },
  { value: "Productivity", emoji: "⚡", label: "Productivity" },
  { value: "Other",        emoji: "✨", label: "Other" },
] as const;

export const FREQUENCIES = [
  { value: "Daily",  label: "Daily",  hint: "Every day" },
  { value: "Weekly", label: "Weekly", hint: "Once a week" },
] as const;

export interface HabitFormValues {
  name:        string;
  description: string;
  category:    string;
  frequency:   string;
  dailyGoal:   number;
}

interface HabitFormProps {
  mode:   "create" | "edit";
  initial?: Partial<HabitFormValues>;
  habitId?: string;
}

const categoryEmoji = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.emoji]));

export default function HabitForm({ mode, initial, habitId }: HabitFormProps) {
  const router = useRouter();

  const [form, setForm] = useState<HabitFormValues>({
    name:        initial?.name        ?? "",
    description: initial?.description ?? "",
    category:    initial?.category    ?? "Health",
    frequency:   initial?.frequency   ?? "Daily",
    dailyGoal:   initial?.dailyGoal   ?? 1,
  });

  const [errors,   setErrors]   = useState<{ name?: string; description?: string; dailyGoal?: string; form?: string }>({});
  const [loading,  setLoading]  = useState(false);

  function set<K extends keyof HabitFormValues>(key: K, value: HabitFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  function validate(): boolean {
    const errs: typeof errors = {};
    if (form.name.trim().length < 1)       errs.name = "Habit name is required";
    else if (form.name.trim().length > 100) errs.name = "Name must be under 100 characters";
    if (form.description.length > 500)      errs.description = "Description must be under 500 characters";
    if (!Number.isInteger(form.dailyGoal) || form.dailyGoal < 1) errs.dailyGoal = "Daily goal must be at least 1";
    else if (form.dailyGoal > 100)          errs.dailyGoal = "Daily goal must be under 100";
    setErrors(errs);
    return Object.keys(errs).filter((k) => k !== "form").length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    const payload = {
      name:        form.name.trim(),
      description: form.description.trim() || undefined,
      category:    form.category,
      frequency:   form.frequency,
      dailyGoal:   form.dailyGoal,
    };

    try {
      const url    = mode === "create" ? "/api/habits" : `/api/habits/${habitId}`;
      const method = mode === "create" ? "POST"        : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.errors) {
          const fieldErrs: typeof errors = {};
          for (const err of data.errors) {
            if (["name", "description", "dailyGoal"].includes(err.field)) {
              fieldErrs[err.field as "name" | "description" | "dailyGoal"] = err.message;
            }
          }
          setErrors(fieldErrs);
        } else {
          setErrors({ form: data.error ?? "Something went wrong. Please try again." });
        }
        return;
      }

      router.push("/habits");
      router.refresh();
    } catch {
      setErrors({ form: "Something went wrong. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {errors.form && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
          {errors.form}
        </div>
      )}

      {/* ── Name ─────────────────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-lg">{categoryEmoji[form.category]}</span>
          <label htmlFor="habit-name" className="text-sm font-medium text-gray-700">
            Habit Name <span className="text-red-400">*</span>
          </label>
        </div>
        <input
          id="habit-name"
          type="text"
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="e.g. Morning Run, Read 20 Pages…"
          maxLength={100}
          className={[
            "w-full border rounded-xl px-4 py-2.5 text-sm bg-white placeholder:text-gray-400",
            "transition-colors focus:outline-none focus:ring-2 focus:ring-garden-400",
            errors.name ? "border-red-400" : "border-gray-200 hover:border-garden-300",
          ].join(" ")}
          aria-invalid={errors.name ? true : undefined}
        />
        {errors.name && <p className="text-xs text-red-500 mt-1.5">⚠ {errors.name}</p>}
      </div>

      {/* ── Description ─────────────────────────────────────────────────── */}
      <div>
        <label htmlFor="habit-description" className="block text-sm font-medium text-gray-700 mb-1.5">
          Description <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <textarea
          id="habit-description"
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="Add details about your habit — when, where, how much…"
          rows={3}
          maxLength={500}
          className={[
            "w-full border rounded-xl px-4 py-2.5 text-sm bg-white placeholder:text-gray-400 resize-none",
            "transition-colors focus:outline-none focus:ring-2 focus:ring-garden-400",
            errors.description ? "border-red-400" : "border-gray-200 hover:border-garden-300",
          ].join(" ")}
        />
        <div className="flex justify-between mt-1">
          {errors.description
            ? <p className="text-xs text-red-500">⚠ {errors.description}</p>
            : <span />}
          <span className="text-xs text-gray-400">{form.description.length}/500</span>
        </div>
      </div>

      {/* ── Category ────────────────────────────────────────────────────── */}
      <div>
        <span className="block text-sm font-medium text-gray-700 mb-2">Category</span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => set("category", cat.value)}
              className={[
                "flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-sm font-medium transition-all",
                form.category === cat.value
                  ? "bg-garden-50 border-garden-400 text-garden-700 ring-1 ring-garden-300"
                  : "bg-white border-gray-200 text-gray-600 hover:border-garden-300",
              ].join(" ")}
              aria-pressed={form.category === cat.value}
            >
              <span className="text-base">{cat.emoji}</span>
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Frequency ────────────────────────────────────────────────────── */}
      <div>
        <span className="block text-sm font-medium text-gray-700 mb-2">Frequency</span>
        <div className="flex gap-2">
          {FREQUENCIES.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => set("frequency", f.value)}
              className={[
                "flex-1 flex flex-col items-start px-4 py-3 rounded-xl border transition-all",
                form.frequency === f.value
                  ? "bg-garden-50 border-garden-400 ring-1 ring-garden-300"
                  : "bg-white border-gray-200 hover:border-garden-300",
              ].join(" ")}
              aria-pressed={form.frequency === f.value}
            >
              <span className={`text-sm font-semibold ${form.frequency === f.value ? "text-garden-700" : "text-gray-700"}`}>
                {f.label}
              </span>
              <span className="text-xs text-gray-400">{f.hint}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Daily goal ──────────────────────────────────────────────────── */}
      <div>
        <label htmlFor="habit-goal" className="block text-sm font-medium text-gray-700 mb-1.5">
          Daily Goal — times per day
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => set("dailyGoal", Math.max(1, form.dailyGoal - 1))}
            className="w-10 h-10 rounded-xl border border-gray-200 bg-white text-gray-600 font-bold hover:border-garden-300 transition-colors"
            aria-label="Decrease goal"
          >
            −
          </button>
          <input
            id="habit-goal"
            type="number"
            min={1}
            max={100}
            value={form.dailyGoal}
            onChange={(e) => set("dailyGoal", parseInt(e.target.value, 10) || 1)}
            className="w-20 text-center border rounded-xl px-2 py-2.5 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-garden-400 border-gray-200"
          />
          <button
            type="button"
            onClick={() => set("dailyGoal", Math.min(100, form.dailyGoal + 1))}
            className="w-10 h-10 rounded-xl border border-gray-200 bg-white text-gray-600 font-bold hover:border-garden-300 transition-colors"
            aria-label="Increase goal"
          >
            +
          </button>
          <span className="text-xs text-gray-400">How many times per day counts as done?</span>
        </div>
        {errors.dailyGoal && <p className="text-xs text-red-500 mt-1.5">⚠ {errors.dailyGoal}</p>}
      </div>

      {/* ── Actions ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 pt-2">
        <Button
          type="submit"
          size="lg"
          loading={loading}
          className="flex-1"
        >
          {loading
            ? (mode === "create" ? "Planting…" : "Saving…")
            : (mode === "create" ? "🌱 Plant Habit" : "Save Changes")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={() => router.back()}
          disabled={loading}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
