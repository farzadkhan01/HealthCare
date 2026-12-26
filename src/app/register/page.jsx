"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/components/AuthProvider";
import { ApiError } from "@/lib/api";
import { useGsapContext } from "@/hooks/useGsapContext";

const ROLE_OPTIONS = [
  { value: "patient", label: "Patient" },
  { value: "professional", label: "Doctor / Specialist" },
  { value: "hospital", label: "Hospital" },
  { value: "laboratory", label: "Laboratory" },
];

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "patient",
    password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const scopeRef = useGsapContext((gsap, _ST, { prefersReduced }) => {
    if (prefersReduced) return;
    gsap.fromTo(
      ".auth-reveal",
      { y: 12, opacity: 0.01 },
      {
        y: 0,
        opacity: 1,
        duration: 0.45,
        stagger: 0.06,
        ease: "power2.out",
        clearProps: "transform,opacity",
      },
    );
  }, []);

  function updateField(field) {
    return (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await register(form);
      router.push("/login?registered=1");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError("An account with that email already exists. Try signing in.");
      } else if (
        err instanceof ApiError &&
        err.status === 429 &&
        err.retryAfter
      ) {
        setError(`${err.message} Try again in ${err.retryAfter}s.`);
      } else {
        setError(err?.message || "Could not complete registration.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main
      ref={scopeRef}
      className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12"
    >
      <div className="glass-surface auth-reveal w-full max-w-md rounded-2xl p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-start gap-3">
          <BrandLogo variant="full" />
          <div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-ink">
              Create your account
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Register as a patient or submit a provider profile for
              verification.
            </p>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="auth-reveal">
            <label
              htmlFor="name"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Full name or organization
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              value={form.name}
              onChange={updateField("name")}
              placeholder="Dr. Tariq Mehmood or Swat Diagnostics"
              className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
            />
          </div>

          <div className="auth-reveal">
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={updateField("email")}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
            />
          </div>

          <div className="auth-reveal">
            <label
              htmlFor="phone"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Phone number
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              required
              value={form.phone}
              onChange={updateField("phone")}
              placeholder="+92 300 0000000"
              className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
            />
          </div>

          <div className="auth-reveal">
            <label
              htmlFor="role"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Account role
            </label>
            <select
              id="role"
              name="role"
              value={form.role}
              onChange={updateField("role")}
              className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="auth-reveal">
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={form.password}
              onChange={updateField("password")}
              placeholder="At least 8 characters"
              className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="auth-reveal mt-2 w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="auth-reveal mt-6 text-center text-sm text-ink-muted">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-brand hover:text-brand-hover"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
