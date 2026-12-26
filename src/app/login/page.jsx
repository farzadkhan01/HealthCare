"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/components/AuthProvider";
import { ApiError } from "@/lib/api";
import { useGsapContext } from "@/hooks/useGsapContext";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const data = await login({ email, password });
      const role = data?.user?.role;
      if (role === "admin") {
        router.push("/admin/providers");
      } else {
        router.push("/booking");
      }
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.status === 429 && err.retryAfter) {
        setError(`${err.message} Try again in ${err.retryAfter}s.`);
      } else {
        setError(err?.message || "Unable to sign in.");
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
              Welcome back
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Sign in to manage appointments, lab bookings, and care profiles in
              Mingora and Swat.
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
            />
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
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="auth-reveal mt-2 w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white opaci transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="auth-reveal mt-6 text-center text-sm text-ink-muted">
          New to HealthCare?{" "}
          <Link
            href="/register"
            className="font-semibold text-brand hover:text-brand-hover"
          >
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}
