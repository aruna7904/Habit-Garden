"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Mail, Flame, Trophy, CheckCircle2 } from "lucide-react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AvatarPicker from "@/components/ui/AvatarPicker";

interface ProfileUser {
  id:               string;
  name:             string;
  email:            string;
  avatarColour:     string;
  totalXP:          number;
  level:            number;
  createdAt:        string;
  habitCount:       number;
  completionCount:  number;
  achievementCount: number;
}

export default function ProfileForm({ user }: { user: ProfileUser }) {
  const router = useRouter();

  const [name,         setName]         = useState(user.name);
  const [avatarColour, setAvatarColour] = useState(user.avatarColour);
  const [nameError,    setNameError]    = useState("");
  const [formError,    setFormError]    = useState("");
  const [saving,       setSaving]       = useState(false);
  const [saved,        setSaved]        = useState(false);

  const initials = name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "?";
  const memberSince = new Date(user.createdAt).toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setNameError(""); setFormError(""); setSaved(false);

    if (name.trim().length < 2) {
      setNameError("Name must be at least 2 characters");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ name: name.trim(), avatarColour }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? "Could not save changes");
        return;
      }
      setSaved(true);
      router.refresh(); // refresh layout so TopBar / Sidebar show new name
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-garden-900">My Profile 👤</h1>
        <p className="text-gray-500 text-sm mt-1">
          Update your display name and avatar colour.
        </p>
      </div>

      {/* ── Stats overview ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Level",        value: user.level,            icon: "🌟" },
          { label: "Total XP",     value: user.totalXP,          icon: "⭐" },
          { label: "Habits",       value: user.habitCount,       icon: "✅" },
          { label: "Completions",  value: user.completionCount,  icon: "🎯" },
        ].map((stat) => (
          <div key={stat.label} className="bg-garden-50 border border-garden-100 rounded-2xl p-4 text-center">
            <div className="text-2xl mb-1">{stat.icon}</div>
            <p className="text-xl font-extrabold text-garden-700">{stat.value}</p>
            <p className="text-xs text-gray-400 font-medium">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* ── Edit form ────────────────────────────────────────────────────── */}
      <Card padding="lg">
        <h2 className="text-base font-semibold text-garden-900 mb-5">Edit Profile</h2>

        <form onSubmit={handleSave} noValidate className="space-y-6">
          {formError && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
              {formError}
            </div>
          )}
          {saved && (
            <div className="bg-garden-50 border border-garden-200 rounded-xl px-4 py-3 text-sm text-garden-700 flex items-center gap-2">
              <CheckCircle2 size={16} /> Profile saved!
            </div>
          )}

          {/* Avatar picker */}
          <AvatarPicker
            initials={initials}
            value={avatarColour}
            onChange={setAvatarColour}
            disabled={saving}
          />

          {/* Name */}
          <Input
            label="Display Name"
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); setNameError(""); }}
            error={nameError}
            maxLength={50}
            disabled={saving}
            placeholder="Your display name"
          />

          {/* Email (read-only) */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">Email Address</label>
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5">
              <Mail size={15} className="text-gray-400 flex-shrink-0" />
              <span className="text-sm text-gray-500">{user.email}</span>
              <span className="ml-auto text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                read-only
              </span>
            </div>
          </div>

          {/* Member since */}
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Calendar size={15} className="text-gray-400" />
            Member since {memberSince}
          </div>

          <Button type="submit" size="lg" loading={saving} className="w-full">
            {saving ? "Saving…" : "Save Changes"}
          </Button>
        </form>
      </Card>

      {/* ── Achievements overview ────────────────────────────────────────── */}
      <Card padding="sm">
        <div className="flex items-center justify-between px-2 py-1">
          <div className="flex items-center gap-2">
            <Trophy size={18} className="text-yellow-500" />
            <span className="text-sm font-semibold text-gray-700">
              {user.achievementCount} achievement{user.achievementCount !== 1 ? "s" : ""} earned
            </span>
          </div>
          <a href="/achievements" className="text-xs text-garden-600 font-medium hover:underline">
            View all →
          </a>
        </div>
      </Card>
    </div>
  );
}
