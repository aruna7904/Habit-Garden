"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { Suspense } from "react";

interface FormState {
  email: string;
  password: string;
}

interface FieldErrors {
  email?: string;
  password?: string;
  form?: string;
}

function LoginForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const from         = searchParams.get("from") ?? "/dashboard";

  const [form, setForm]       = useState<FormState>({ email: "", password: "" });
  const [errors, setErrors]   = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  function update(field: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function validate(): boolean {
    const errs: FieldErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email    = "Please enter a valid email address";
    if (!form.password)                                   errs.password = "Password is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email.trim(), password: form.password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrors({ form: data.error ?? "Login failed. Please check your credentials." });
        return;
      }

      router.push(from.startsWith("/") ? from : "/dashboard");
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
        <div className="text-5xl mb-3">🌻</div>
        <h1 className="text-2xl font-bold text-garden-900">Welcome back</h1>
        <p className="text-gray-500 text-sm">Your garden missed you. Let&apos;s keep growing.</p>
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
            placeholder="Your password"
            autoComplete="current-password"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
            error={errors.password}
            leftIcon={<Lock size={16} />}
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

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            className="w-full mt-2"
          >
            {loading ? "Logging in…" : "Log In 🌿"}
          </Button>
        </form>
      </Card>

      {/* Register link */}
      <p className="text-center text-sm text-gray-500">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="text-garden-600 font-medium hover:text-garden-800 hover:underline transition-colors">
          Create one free
        </Link>
      </p>
    </div>
  );
}

// useSearchParams requires Suspense boundary
export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="text-4xl animate-bounce">🌱</div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
