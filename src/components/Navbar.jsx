"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/components/AuthProvider";

const NAV_LINKS = [
  { href: "/services", label: "Services" },
  { href: "/providers?type=professional", label: "Doctors" },
  { href: "/providers?type=hospital", label: "Hospitals" },
  { href: "/providers?type=laboratory", label: "Labs" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  async function handleLogout() {
    await logout();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="glass-surface sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <BrandLogo variant="full" />

        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition ${
                  active ? "text-brand" : "text-ink-muted hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          {user ? (
            <Link
              href={user.role === "admin" ? "/admin/providers" : "/booking"}
              className={`text-sm font-medium transition ${
                pathname === "/booking" || pathname.startsWith("/admin")
                  ? "text-brand"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {user.role === "admin" ? "Admin Queue" : "My Bookings"}
            </Link>
          ) : null}
        </nav>

        <div className="flex items-center gap-2.5">
          {loading ? (
            <div className="h-9 w-20 animate-pulse rounded-xl bg-border-subtle" />
          ) : user ? (
            <>
              <span className="hidden rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand sm:inline-flex">
                {user.role}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl border border-border-subtle bg-white px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-canvas"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-3.5 py-2 text-sm font-medium text-ink-muted transition hover:text-ink"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-hover"
              >
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
