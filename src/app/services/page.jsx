"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { api, ApiError } from "@/lib/api";
import { useGsapContext } from "@/hooks/useGsapContext";

export default function ServicesPage() {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);
  const limit = 9;

  const [services, setServices] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const scopeRef = useGsapContext(
    (gsap, _ST, { prefersReduced }) => {
      if (prefersReduced || loading || services.length === 0) return;
      gsap.fromTo(
        ".service-card",
        { y: 12, opacity: 0.2 },
        {
          y: 0,
          opacity: 1,
          duration: 0.38,
          stagger: 0.05,
          ease: "power2.out",
          clearProps: "transform,opacity",
        },
      );
    },
    [loading, services.length, page, sort],
  );

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const data = await api.get("/api/services", {
          search,
          sort,
          page,
          limit,
        });
        if (!active) return;
        const items = data?.services ?? data?.items ?? data?.data ?? [];
        setServices(Array.isArray(items) ? items : []);
        setTotal(data?.total ?? items.length ?? 0);
        setTotalPages(Math.max(1, data?.totalPages ?? 1));
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not load medical services.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, sort, page]);

  return (
    <div ref={scopeRef} className="min-h-screen bg-canvas">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-brand uppercase">
              Mingora &amp; Swat Directory
            </p>
            <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-ink">
              Medical services
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Browse consultations, diagnostic panels, and clinical care
              options.
            </p>
          </div>
          <p className="tabular-metrics text-sm font-medium text-ink-muted">
            {loading ? "Loading..." : `${total} services available`}
          </p>
        </div>

        <section className="glass-surface mt-6 grid gap-3 rounded-2xl p-4 sm:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search cardiology, CBC, ultrasound..."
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
            <option value="name">Sort: Name (A–Z)</option>
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Sort: Price (Low to High)</option>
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
                className="h-44 animate-pulse rounded-2xl border border-border-subtle bg-white p-5"
              />
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-border-subtle bg-white p-10 text-center">
            <p className="font-heading text-base font-semibold text-ink">
              No matching services found
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              Try clearing your search term or switching the sort order.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <article
                key={service._id || service.id || service.name}
                className="service-card flex flex-col justify-between rounded-2xl border border-border-subtle bg-white p-5 shadow-xs transition hover:border-brand/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-heading text-lg font-semibold text-ink">
                      {service.name}
                    </h2>
                    {service.category ? (
                      <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand">
                        {service.category}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 line-clamp-3 text-sm text-ink-muted">
                    {service.description ||
                      "Available through verified Mingora and Swat providers."}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#F1F5F9] pt-4">
                  <span className="tabular-metrics text-sm font-semibold text-ink">
                    {typeof service.price === "number"
                      ? `PKR ${service.price.toLocaleString()}`
                      : "Consultation fee varies"}
                  </span>
                  <Link
                    href={`/providers?service=${encodeURIComponent(service._id || service.id)}&serviceName=${encodeURIComponent(service.name)}`}
                    className="text-sm font-semibold text-[#0F766E] hover:text-[#115E59]"
                  >
                    Find providers →
                  </Link>
                </div>
              </article>
            ))}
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
