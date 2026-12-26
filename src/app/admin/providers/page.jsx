"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/components/AuthProvider";
import { api, ApiError } from "@/lib/api";
import { useGsapContext } from "@/hooks/useGsapContext";

const STATUS_TABS = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

const TYPE_TABS = [
  { key: "all", label: "All Types" },
  { key: "professionals", label: "Doctors" },
  { key: "hospitals", label: "Hospitals" },
  { key: "laboratories", label: "Laboratories" },
];

const STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  approved: "bg-brand-soft text-brand border-[#99F6E4]",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

const VERIFICATION_ENDPOINTS = {
  professional: (id) => `/api/admin/professionals/${id}/verification`,
  hospital: (id) => `/api/admin/hospital/${id}/verification`,
  laboratory: (id) => `/api/admin/laboratories/${id}/verification`,
};

function flattenAdminProviders(data, activeType) {
  const items = [];

  if (
    (activeType === "all" || activeType === "professionals") &&
    Array.isArray(data?.professionals)
  ) {
    data.professionals.forEach((doc) => {
      items.push({
        id: String(doc._id || doc.id),
        kind: "professional",
        kindLabel: "Doctor",
        name: doc.user?.name || "Doctor",
        accountName: doc.user?.name || "",
        email: doc.user?.email || "",
        primaryMeta: [doc.specialization, doc.qualification]
          .filter(Boolean)
          .join(" · "),
        services: Array.isArray(doc.services) ? doc.services : [],
        status: doc.verificationStatus || "pending",
        createdAt: doc.createdAt || null,
      });
    });
  }

  if (
    (activeType === "all" || activeType === "hospitals") &&
    Array.isArray(data?.hospitals)
  ) {
    data.hospitals.forEach((hosp) => {
      items.push({
        id: String(hosp._id || hosp.id),
        kind: "hospital",
        kindLabel: "Hospital",
        name: hosp.name || hosp.user?.name || "Hospital",
        accountName: hosp.user?.name || "",
        email: hosp.user?.email || "",
        primaryMeta: hosp.address || "",
        services: Array.isArray(hosp.services) ? hosp.services : [],
        status: hosp.verificationStatus || "pending",
        createdAt: hosp.createdAt || null,
      });
    });
  }

  if (
    (activeType === "all" || activeType === "laboratories") &&
    Array.isArray(data?.laboratories)
  ) {
    data.laboratories.forEach((lab) => {
      items.push({
        id: String(lab._id || lab.id),
        kind: "laboratory",
        kindLabel: "Laboratory",
        name: lab.name || lab.user?.name || "Laboratory",
        accountName: lab.user?.name || "",
        email: lab.user?.email || "",
        primaryMeta: lab.address || "",
        services: Array.isArray(lab.services) ? lab.services : [],
        status: lab.verificationStatus || "pending",
        createdAt: lab.createdAt || null,
      });
    });
  }

  return items;
}

function checkHasNextPage(data, activeType, limit) {
  const buckets = [];
  if (activeType === "all" || activeType === "professionals") {
    buckets.push(data?.professionals);
  }
  if (activeType === "all" || activeType === "hospitals") {
    buckets.push(data?.hospitals);
  }
  if (activeType === "all" || activeType === "laboratories") {
    buckets.push(data?.laboratories);
  }
  return buckets.some((arr) => Array.isArray(arr) && arr.length >= limit);
}

export default function AdminProvidersPage() {
  const { user, loading: authLoading } = useAuth();
  const isAdmin = user?.role === "admin";

  const [status, setStatus] = useState("pending");
  const [type, setType] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("-createdAt");
  const [page, setPage] = useState(1);
  const limit = 20;

  const [providers, setProviders] = useState([]);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const requestIdRef = useRef(0);

  const loadQueue = useCallback(async () => {
    if (!user || !isAdmin) {
      setProviders([]);
      setHasNextPage(false);
      setLoading(false);
      return;
    }

    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError("");

    try {
      const data = await api.get("/api/admin/providers", {
        status,
        type,
        ...(search.trim() ? { search: search.trim() } : {}),
        sort,
        page,
        limit,
      });

      if (reqId !== requestIdRef.current) return;
      setProviders(flattenAdminProviders(data, type));
      setHasNextPage(checkHasNextPage(data, type, limit));
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setProviders([]);
      setHasNextPage(false);
      if (err instanceof ApiError && err.status === 429 && err.retryAfter) {
        setError(`${err.message} Try again in ${err.retryAfter}s.`);
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not load provider verification queue.",
        );
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [user, isAdmin, status, type, search, sort, page, limit]);

  useEffect(() => {
    if (authLoading) return;
    if (!user || !isAdmin) {
      setProviders([]);
      setHasNextPage(false);
      setLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      loadQueue();
    }, 220);

    return () => clearTimeout(timer);
  }, [authLoading, user, isAdmin, loadQueue]);

  const scopeRef = useGsapContext(
    (gsap, _ST, { prefersReduced }) => {
      if (prefersReduced || loading || providers.length === 0) return;
      gsap.fromTo(
        ".admin-provider-card",
        { y: 10, opacity: 0.2 },
        {
          y: 0,
          opacity: 1,
          duration: 0.32,
          stagger: 0.04,
          ease: "power2.out",
          clearProps: "transform,opacity",
        },
      );
    },
    [loading, providers.length, status, type, page, sort],
  );

  async function handleVerify(item, nextStatus) {
    const endpointBuilder = VERIFICATION_ENDPOINTS[item.kind];
    if (!endpointBuilder) return;

    const key = `${item.kind}-${item.id}`;
    setBusyKey(key);
    setError("");
    setSuccess("");

    try {
      await api.patch(endpointBuilder(item.id), {
        verificationStatus: nextStatus,
      });
      setSuccess(`${item.name} marked as ${nextStatus}.`);
      await loadQueue();
    } catch (err) {
      if (err instanceof ApiError && err.status === 429 && err.retryAfter) {
        setError(`${err.message} Try again in ${err.retryAfter}s.`);
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : `Could not update ${item.name}.`,
        );
      }
    } finally {
      setBusyKey("");
    }
  }

  return (
    <div ref={scopeRef} className="min-h-screen bg-canvas">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-brand uppercase">
              Admin Moderation
            </p>
            <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-ink">
              Provider verification queue
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Review doctor, hospital, and laboratory registrations before they
              appear publicly in Mingora and Swat.
            </p>
          </div>
          {isAdmin ? (
            <p className="tabular-metrics text-sm font-medium text-ink-muted">
              {loading ? "Loading..." : `${providers.length} shown`}
            </p>
          ) : null}
        </div>

        {authLoading ? (
          <div className="mt-8 h-48 animate-pulse rounded-2xl border border-border-subtle bg-white" />
        ) : !user ? (
          <div className="mt-8 rounded-2xl border border-border-subtle bg-white p-10 text-center">
            <h2 className="font-heading text-lg font-semibold text-ink">
              Sign in as an admin
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Provider verification requires an authenticated admin account.
            </p>
            <Link
              href="/login"
              className="mt-5 inline-flex rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              Sign in
            </Link>
          </div>
        ) : !isAdmin ? (
          <div className="mt-8 rounded-2xl border border-border-subtle bg-white p-10 text-center">
            <h2 className="font-heading text-lg font-semibold text-ink">
              Admin access required
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Signed in as{" "}
              <span className="font-semibold text-ink">{user.role}</span>. Only
              admin accounts can review or verify providers.
            </p>
            <Link
              href="/providers"
              className="mt-5 inline-flex rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              Browse public directory
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {STATUS_TABS.map((tab) => {
                  const active = status === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setStatus(tab.key);
                        setPage(1);
                      }}
                      className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                        active
                          ? "bg-brand text-white"
                          : "border border-border-subtle bg-white text-ink-muted hover:text-ink"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {TYPE_TABS.map((tab) => {
                  const active = type === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setType(tab.key);
                        setPage(1);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-brand-soft text-brand"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <section className="glass-surface mt-4 grid gap-3 rounded-2xl p-4 sm:grid-cols-3">
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Search specialization, qualification, name, or address..."
                className="rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft sm:col-span-2"
              />
              <select
                value={sort}
                onChange={(e) => {
                  setPage(1);
                  setSort(e.target.value);
                }}
                className="rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
              >
                <option value="-createdAt">Sort: Newest</option>
                <option value="name">Sort: Name (A–Z)</option>
                <option value="createdAt">Sort: Oldest</option>
              </select>
            </section>

            {error ? (
              <div
                role="alert"
                className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {error}
              </div>
            ) : null}

            {success ? (
              <div
                role="status"
                className="mt-6 rounded-2xl border border-[#99F6E4] bg-brand-soft/60 px-4 py-3 text-sm text-brand"
              >
                {success}
              </div>
            ) : null}

            {loading ? (
              <div className="mt-6 space-y-3">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-28 animate-pulse rounded-2xl border border-border-subtle bg-white"
                  />
                ))}
              </div>
            ) : providers.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-border-subtle bg-white p-10 text-center">
                <p className="font-heading text-base font-semibold text-ink">
                  No providers in this queue
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  Try switching status or provider-type filters, or clear your
                  search.
                </p>
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                {providers.map((item) => {
                  const key = `${item.kind}-${item.id}`;
                  const isBusy = busyKey === key;
                  const badgeClass =
                    STATUS_STYLES[item.status] ||
                    "bg-[#F1F5F9] text-ink-muted border-border-subtle";
                  const serviceNames = item.services
                    .map((s) =>
                      typeof s === "object" && s !== null ? s.name : "",
                    )
                    .filter(Boolean);

                  return (
                    <article
                      key={key}
                      className="admin-provider-card flex flex-col justify-between gap-4 rounded-2xl border border-border-subtle bg-white p-5 shadow-xs sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-medium text-ink-muted">
                            {item.kindLabel}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeClass}`}
                          >
                            {item.status}
                          </span>
                          {item.createdAt ? (
                            <span className="tabular-metrics text-xs text-ink-muted">
                              {new Date(item.createdAt).toLocaleDateString()}
                            </span>
                          ) : null}
                        </div>

                        <h2 className="mt-2 font-heading text-lg font-semibold text-ink">
                          {item.name}
                        </h2>

                        {item.primaryMeta ? (
                          <p className="mt-0.5 text-sm text-ink-muted">
                            {item.primaryMeta}
                          </p>
                        ) : null}

                        <p className="mt-1 text-xs text-[#64748B]">
                          {item.accountName && item.accountName !== item.name
                            ? `Owner: ${item.accountName}`
                            : null}
                          {item.accountName &&
                          item.accountName !== item.name &&
                          item.email
                            ? " · "
                            : null}
                          {item.email || null}
                        </p>

                        {serviceNames.length > 0 ? (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {serviceNames.slice(0, 4).map((sName) => (
                              <span
                                key={sName}
                                className="rounded-lg border border-border-subtle bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink-muted"
                              >
                                {sName}
                              </span>
                            ))}
                            {serviceNames.length > 4 ? (
                              <span className="px-1 py-0.5 text-[11px] text-ink-muted">
                                +{serviceNames.length - 4} more
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {item.status !== "approved" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleVerify(item, "approved")}
                            className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
                          >
                            {isBusy ? "Updating..." : "Approve"}
                          </button>
                        ) : null}

                        {item.status !== "rejected" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleVerify(item, "rejected")}
                            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                          >
                            {isBusy ? "Updating..." : "Reject"}
                          </button>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-sm font-medium text-ink disabled:opacity-50"
              >
                Previous
              </button>
              <span className="tabular-metrics text-sm text-ink-muted">
                Page {page}
              </span>
              <button
                type="button"
                disabled={!hasNextPage || loading}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-sm font-medium text-ink disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
