"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, User, Mail, Lock } from "lucide-react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

interface FormState {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  form?: string;
}

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm]           = useState<FormState>({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors]       = useState<FieldErrors>({});
  const [loading, setLoading]     = useState(false);
  const [showPass, setShowPass]   = useState(false);
  const [showConf, setShowConf]   = useState(false);

  function update(field: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    // Clear field error on change
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function validate(): boolean {
    const errs: FieldErrors = {};
    if (form.name.trim().length < 2)              errs.name            = "Name must be at least 2 characters";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email   = "Please enter a valid email address";
    if (form.password.length < 8)                 errs.password        = "Password must be at least 8 characters";
    if (form.password !== form.confirmPassword)   errs.confirmPassword = "Passwords do not match";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name.trim(), email: form.email.trim(), password: form.password }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 409) {
          setErrors({ email: "An account with this email already exists" });
        } else if (data.errors) {
          const fieldErrs: FieldErrors = {};
          for (const e of data.errors) {
            if (e.field in form) fieldErrs[e.field as keyof FieldErrors] = e.message;
          }
          setErrors(fieldErrs);
        } else {
          setErrors({ form: data.error ?? "Registration failed. Please try again." });
        }
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrors({ form: "Something went wrong. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-1">
        <div className="text-5xl mb-3">🌱</div>
        <h1 className="text-2xl font-bold text-garden-900">Start your garden</h1>
        <p className="text-gray-500 text-sm">Create an account and plant your first habit today.</p>
      </div>

      {/* Form card */}
      <Card padding="lg">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Global error */}
          {errors.form && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
              {errors.form}
            </div>
          )}

          <Input
            label="Full Name"
            type="text"
            placeholder="Alice Garden"
            autoComplete="name"
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            error={errors.name}
            leftIcon={<User size={16} />}
            disabled={loading}
            required
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="alice@example.com"
            autoComplete="email"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            error={errors.email}
            leftIcon={<Mail size={16} />}
            disabled={loading}
            required
          />

          <Input
            label="Password"
            type={showPass ? "text" : "password"}
            placeholder="At least 8 characters"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
            error={errors.password}
            leftIcon={<Lock size={16} />}
            hint="Minimum 8 characters"
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? "Hide password" : "Show password"}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
            disabled={loading}
            required
          />

          <Input
            label="Confirm Password"
            type={showConf ? "text" : "password"}
            placeholder="Repeat your password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={(e) => update("confirmPassword", e.target.value)}
            error={errors.confirmPassword}
            leftIcon={<Lock size={16} />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowConf((v) => !v)}
                aria-label={showConf ? "Hide password" : "Show password"}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                {showConf ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
            disabled={loading}
            required
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            className="w-full mt-2"
          >
            {loading ? "Creating account…" : "Create Account 🌱"}
          </Button>
        </form>
      </Card>

      {/* Login link */}
      <p className="text-center text-sm text-gray-500">
        Already have an account?{" "}
        <Link href="/login" className="text-garden-600 font-medium hover:text-garden-800 hover:underline transition-colors">
          Log in
        </Link>
      </p>
    </div>
  );
}
