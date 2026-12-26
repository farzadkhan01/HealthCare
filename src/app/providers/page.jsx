"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { api, ApiError } from "@/lib/api";
import { useGsapContext } from "@/hooks/useGsapContext";

const TYPE_TABS = [
  { key: "all", label: "All Providers" },
  { key: "professionals", label: "Doctors" },
  { key: "hospitals", label: "Hospitals" },
  { key: "laboratories", label: "Laboratories" },
];

function normalizeTabType(raw) {
  const value = String(raw || "all")
    .trim()
    .toLowerCase();
  if (value === "professional" || value === "professionals") {
    return "professionals";
  }
  if (value === "hospital" || value === "hospitals") return "hospitals";
  if (value === "laboratory" || value === "laboratories") {
    return "laboratories";
  }
  return "all";
}

function toSingularType(pluralOrSingular) {
  const value = String(pluralOrSingular || "").toLowerCase();
  if (value === "hospital" || value === "hospitals") return "hospital";
  if (value === "laboratory" || value === "laboratories") return "laboratory";
  return "professional";
}

function flattenProviders(data, activeType) {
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
        name: doc.user?.name || doc.name || "Doctor",
        meta:
          doc.specialization ||
          doc.qualification ||
          "Mingora & Swat, Khyber Pakhtunkhwa",
        services: Array.isArray(doc.services) ? doc.services : [],
        verified: doc.verificationStatus === "approved",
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
        meta: hosp.address || "Mingora & Swat, Khyber Pakhtunkhwa",
        services: Array.isArray(hosp.services) ? hosp.services : [],
        verified: hosp.verificationStatus === "approved",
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
        meta: lab.address || "Mingora & Swat, Khyber Pakhtunkhwa",
        services: Array.isArray(lab.services) ? lab.services : [],
        verified: lab.verificationStatus === "approved",
      });
    });
  }

  return items;
}

function ProvidersContent() {
  const searchParams = useSearchParams();
  const [type, setType] = useState(normalizeTabType(searchParams.get("type")));
  const [service, setService] = useState(searchParams.get("service") || "");
  const [serviceName, setServiceName] = useState(
    searchParams.get("serviceName") || "",
  );
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("-createdAt");
  const [page, setPage] = useState(1);
  const limit = 9;

  const [providers, setProviders] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setType(normalizeTabType(searchParams.get("type")));
    setService(searchParams.get("service") || "");
    setServiceName(searchParams.get("serviceName") || "");
    setPage(1);
  }, [searchParams]);

  const scopeRef = useGsapContext(
    (gsap, _ST, { prefersReduced }) => {
      if (prefersReduced || loading || providers.length === 0) return;
      gsap.fromTo(
        ".provider-card",
        { y: 10, opacity: 0.2 },
        {
          y: 0,
          opacity: 1,
          duration: 0.35,
          stagger: 0.05,
          ease: "power2.out",
          clearProps: "transform,opacity",
        },
      );
    },
    [loading, providers.length, page, type, sort],
  );

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const query = {
          type,
          ...(service ? { service } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
          sort,
          page,
          limit,
        };

        const data = await api.get("/api/providers", query);
        if (!active) return;

        const list = flattenProviders(data, type);
        setProviders(list);
        setTotal(typeof data?.total === "number" ? data.total : list.length);
        setTotalPages(Math.max(1, data?.totalPages ?? 1));
      } catch (err) {
        if (!active) return;
        setProviders([]);
        setTotal(0);
        setTotalPages(1);
        setError(
          err instanceof ApiError ? err.message : "Could not load providers.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [type, service, search, sort, page]);

  const activeServiceLabel = useMemo(() => {
    if (serviceName) return serviceName;
    if (!service) return "";
    for (const item of providers) {
      const match = item.services.find(
        (s) =>
          typeof s === "object" &&
          s !== null &&
          String(s._id || s.id) === String(service),
      );
      if (match?.name) return match.name;
    }
    return "Selected service";
  }, [service, serviceName, providers]);

  return (
    <div ref={scopeRef} className="min-h-screen bg-canvas">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-brand uppercase">
              Mingora &amp; Swat Network
            </p>
            <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-ink">
              Healthcare providers
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Browse verified specialists, hospitals, and diagnostic
              laboratories across Swat.
            </p>
          </div>
          <p className="tabular-metrics text-sm font-medium text-ink-muted">
            {loading ? "Loading..." : `${total} providers found`}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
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
          {activeServiceLabel ? (
            <button
              type="button"
              onClick={() => {
                setService("");
                setServiceName("");
                setPage(1);
              }}
              className="rounded-xl bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand"
            >
              Service: {activeServiceLabel} ×
            </button>
          ) : null}
        </div>

        <section className="glass-surface mt-4 grid gap-3 rounded-2xl p-4 sm:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search specialization, hospital, lab, or Mingora area..."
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
            className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-48 animate-pulse rounded-2xl border border-border-subtle bg-white p-5"
              />
            ))}
          </div>
        ) : providers.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-border-subtle bg-white p-10 text-center">
            <p className="font-heading text-base font-semibold text-ink">
              No providers match these filters
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              Try switching tabs, clearing the service filter, or adjusting your
              search term.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {providers.map((item) => {
              const serviceNames = item.services
                .map((s) => (typeof s === "object" && s !== null ? s.name : ""))
                .filter(Boolean);
              const bookingHref = `/booking?providerId=${encodeURIComponent(item.id)}&providerType=${encodeURIComponent(toSingularType(item.kind))}${service ? `&service=${encodeURIComponent(service)}` : ""}`;

              return (
                <article
                  key={`${item.kind}-${item.id}`}
                  className="provider-card flex flex-col justify-between rounded-2xl border border-border-subtle bg-white p-5 shadow-xs transition hover:border-brand/40"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-medium text-ink-muted">
                        {item.kindLabel}
                      </span>
                      {item.verified ? (
                        <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                          Verified
                        </span>
                      ) : null}
                    </div>
                    <h2 className="mt-3 font-heading text-lg font-semibold text-ink">
                      {item.name}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">{item.meta}</p>

                    {serviceNames.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {serviceNames.slice(0, 3).map((sName) => (
                          <span
                            key={sName}
                            className="rounded-lg bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink-muted border border-border-subtle"
                          >
                            {sName}
                          </span>
                        ))}
                        {serviceNames.length > 3 ? (
                          <span className="px-1 py-0.5 text-[11px] text-ink-muted">
                            +{serviceNames.length - 3} more
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-5 flex items-center justify-end border-t border-[#F1F5F9] pt-4">
                    <Link
                      href={bookingHref}
                      className="rounded-xl bg-brand px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-hover"
                    >
                      Book visit
                    </Link>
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
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-sm font-medium text-ink disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </main>
    </div>
  );
}

export default function ProvidersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas">
          <Navbar />
        </div>
      }
    >
      <ProvidersContent />
    </Suspense>
  );
}
