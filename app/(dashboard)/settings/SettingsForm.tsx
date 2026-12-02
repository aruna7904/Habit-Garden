"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock, CheckCircle2, Shield, User, Mail } from "lucide-react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

interface SettingsUser {
  id:        string;
  name:      string;
  email:     string;
  createdAt: string;
}

export default function SettingsForm({ user }: { user: SettingsUser }) {
  const [currentPass,  setCurrentPass]  = useState("");
  const [newPass,      setNewPass]      = useState("");
  const [confirmPass,  setConfirmPass]  = useState("");
  const [showCurrent,  setShowCurrent]  = useState(false);
  const [showNew,      setShowNew]      = useState(false);
  const [showConfirm,  setShowConfirm]  = useState(false);
  const [errors,       setErrors]       = useState<Record<string, string>>({});
  const [formError,    setFormError]    = useState("");
  const [saving,       setSaving]       = useState(false);
  const [saved,        setSaved]        = useState(false);

  function validate() {
    const e: Record<string, string> = {};
    if (!currentPass)                              e.currentPassword = "Current password is required";
    if (newPass.length < 8)                        e.newPassword     = "New password must be at least 8 characters";
    if (newPass !== confirmPass)                   e.confirmPassword = "Passwords do not match";
    if (newPass === currentPass && newPass !== "") e.newPassword     = "New password must differ from current password";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(""); setSaved(false);
    if (!validate()) return;

    setSaving(true);
    try {
      const res = await fetch("/api/profile/password", {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ currentPassword: currentPass, newPassword: newPass, confirmPassword: confirmPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 400 && data.error?.includes("incorrect")) {
          setErrors({ currentPassword: "Current password is incorrect" });
        } else if (data.errors) {
          const fe: Record<string, string> = {};
          for (const err of data.errors) fe[err.field] = err.message;
          setErrors(fe);
        } else {
          setFormError(data.error ?? "Could not update password");
        }
        return;
      }
      setSaved(true);
      setCurrentPass(""); setNewPass(""); setConfirmPass("");
      setTimeout(() => setSaved(false), 4000);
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
        <h1 className="text-2xl font-bold text-garden-900">Settings ⚙️</h1>
        <p className="text-gray-500 text-sm mt-1">
          Manage your account security.
        </p>
      </div>

      {/* ── Account info (read-only) ─────────────────────────────────────── */}
      <Card padding="lg">
        <h2 className="text-base font-semibold text-garden-900 mb-4 flex items-center gap-2">
          <User size={18} className="text-garden-500" /> Account Info
        </h2>
        <div className="space-y-3">
          <div className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3">
            <User size={16} className="text-gray-400 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-400 font-medium">Display Name</p>
              <p className="text-sm text-gray-700 font-medium">{user.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3">
            <Mail size={16} className="text-gray-400 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-400 font-medium">Email Address</p>
              <p className="text-sm text-gray-700 font-medium">{user.email}</p>
            </div>
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-3">
          To change your name or avatar, visit{" "}
          <a href="/profile" className="text-garden-600 hover:underline font-medium">My Profile</a>.
        </p>
      </Card>

      {/* ── Change password ──────────────────────────────────────────────── */}
      <Card padding="lg">
        <h2 className="text-base font-semibold text-garden-900 mb-5 flex items-center gap-2">
          <Shield size={18} className="text-garden-500" /> Change Password
        </h2>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
              {formError}
            </div>
          )}
          {saved && (
            <div className="bg-garden-50 border border-garden-200 rounded-xl px-4 py-3 text-sm text-garden-700 flex items-center gap-2">
              <CheckCircle2 size={16} /> Password updated successfully!
            </div>
          )}

          <Input
            label="Current Password"
            type={showCurrent ? "text" : "password"}
            value={currentPass}
            onChange={(e) => { setCurrentPass(e.target.value); setErrors((p) => ({ ...p, currentPassword: "" })); }}
            error={errors.currentPassword}
            leftIcon={<Lock size={15} />}
            rightIcon={
              <button type="button" onClick={() => setShowCurrent((v) => !v)}
                aria-label={showCurrent ? "Hide" : "Show"} className="text-gray-400 hover:text-gray-600">
                {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            }
            disabled={saving}
            autoComplete="current-password"
          />

          <Input
            label="New Password"
            type={showNew ? "text" : "password"}
            value={newPass}
            onChange={(e) => { setNewPass(e.target.value); setErrors((p) => ({ ...p, newPassword: "" })); }}
            error={errors.newPassword}
            hint="At least 8 characters"
            leftIcon={<Lock size={15} />}
            rightIcon={
              <button type="button" onClick={() => setShowNew((v) => !v)}
                aria-label={showNew ? "Hide" : "Show"} className="text-gray-400 hover:text-gray-600">
                {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            }
            disabled={saving}
            autoComplete="new-password"
          />

          <Input
            label="Confirm New Password"
            type={showConfirm ? "text" : "password"}
            value={confirmPass}
            onChange={(e) => { setConfirmPass(e.target.value); setErrors((p) => ({ ...p, confirmPassword: "" })); }}
            error={errors.confirmPassword}
            leftIcon={<Lock size={15} />}
            rightIcon={
              <button type="button" onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? "Hide" : "Show"} className="text-gray-400 hover:text-gray-600">
                {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            }
            disabled={saving}
            autoComplete="new-password"
          />

          <Button type="submit" size="lg" loading={saving} className="w-full mt-2">
            {saving ? "Updating…" : "Update Password 🔒"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
