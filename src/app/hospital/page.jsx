"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/components/AuthProvider";
import { api, ApiError } from "@/lib/api";
import { useGsapContext } from "@/hooks/useGsapContext";

const STATUS_META = {
  pending: {
    label: "Pending verification",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    description:
      "Your profile is in the admin review queue. Once approved, it will appear in the public directory and accept bookings.",
  },
  approved: {
    label: "Approved & live",
    badgeClass: "bg-brand-soft text-brand border-[#99F6E4]",
    description:
      "Patients in Mingora and Swat can find your hospital and book any of your selected services.",
  },
  rejected: {
    label: "Not approved",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    description:
      "An admin rejected this listing. Update your details if needed and contact support for re-verification.",
  },
};

function extractServiceIds(services) {
  if (!Array.isArray(services)) return [];
  const unique = new Set();
  for (const svc of services) {
    if (!svc) continue;
    const id = typeof svc === "object" ? svc._id || svc.id : svc;
    if (id) unique.add(String(id));
  }
  return Array.from(unique);
}

async function deleteHospitalRequest(id) {
  if (typeof api.delete === "function") {
    return api.delete(`/api/hospital/${id}`);
  }
  const res = await fetch(`/api/hospital/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data?.message || data?.error || "Could not delete hospital profile.",
      res.status,
    );
  }
  return data;
}

export default function HospitalProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const canManage = user?.role === "hospital" || user?.role === "admin";

  const [hospital, setHospital] = useState(null);
  const [servicesCatalog, setServicesCatalog] = useState([]);
  const [serviceSearch, setServiceSearch] = useState("");
  const [form, setForm] = useState({
    name: "",
    address: "",
    services: [],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const syncFormFromHospital = useCallback((doc) => {
    if (!doc) {
      setForm({ name: "", address: "", services: [] });
      return;
    }
    setForm({
      name: doc.name || "",
      address: doc.address || "",
      services: extractServiceIds(doc.services),
    });
  }, []);

  const loadData = useCallback(async () => {
    if (!user || !canManage) {
      setHospital(null);
      setServicesCatalog([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [profileRes, servicesRes] = await Promise.all([
        api.get("/api/hospital"),
        api.get("/api/services", { limit: 100, page: 1 }),
      ]);

      const nextHospital = profileRes?.hospital ?? null;
      setHospital(nextHospital);
      syncFormFromHospital(nextHospital);

      const rawServices =
        servicesRes?.services ?? servicesRes?.items ?? servicesRes?.data ?? [];
      const activeServices = Array.isArray(rawServices)
        ? rawServices.filter((svc) => svc && svc.isActive !== false)
        : [];
      setServicesCatalog(activeServices);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not load your hospital profile.",
      );
    } finally {
      setLoading(false);
    }
  }, [user, canManage, syncFormFromHospital]);

  useEffect(() => {
    if (!authLoading) loadData();
  }, [authLoading, loadData]);

  const scopeRef = useGsapContext(
    (gsap, _ST, { prefersReduced }) => {
      if (prefersReduced || loading) return;
      gsap.fromTo(
        ".hospital-reveal",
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
    [loading, Boolean(hospital)],
  );

  const filteredServices = useMemo(() => {
    const query = serviceSearch.trim().toLowerCase();
    if (!query) return servicesCatalog;
    return servicesCatalog.filter((svc) => {
      const name = String(svc.name || "").toLowerCase();
      const category = String(svc.category || "").toLowerCase();
      return name.includes(query) || category.includes(query);
    });
  }, [servicesCatalog, serviceSearch]);

  const selectedServiceNames = useMemo(() => {
    const nameById = new Map(
      servicesCatalog.map((svc) => [String(svc._id || svc.id), svc.name]),
    );
    if (Array.isArray(hospital?.services)) {
      hospital.services.forEach((svc) => {
        if (typeof svc === "object" && svc !== null && svc.name) {
          nameById.set(String(svc._id || svc.id), svc.name);
        }
      });
    }
    return form.services.map((id) => nameById.get(id)).filter(Boolean);
  }, [form.services, servicesCatalog, hospital]);

  function toggleService(serviceId) {
    const id = String(serviceId);
    setForm((prev) => {
      const exists = prev.services.includes(id);
      return {
        ...prev,
        services: exists
          ? prev.services.filter((item) => item !== id)
          : [...prev.services, id],
      };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const trimmedName = form.name.trim();
    const trimmedAddress = form.address.trim();

    if (!trimmedName || !trimmedAddress) {
      setError("Please provide both the hospital name and address.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        address: trimmedAddress,
        services: Array.from(new Set(form.services)),
      };

      const hospitalId = hospital?._id || hospital?.id;
      const res = hospitalId
        ? await api.patch(`/api/hospital/${hospitalId}`, payload)
        : await api.post("/api/hospital", payload);

      const saved = res?.hospital ?? null;
      setHospital(saved);
      syncFormFromHospital(saved);
      setSuccess(
        hospitalId
          ? "Hospital profile updated."
          : "Hospital profile submitted for admin verification.",
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 429 && err.retryAfter) {
        setError(`${err.message} Try again in ${err.retryAfter}s.`);
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not save hospital profile.",
        );
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    const hospitalId = hospital?._id || hospital?.id;
    if (!hospitalId) return;

    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      await deleteHospitalRequest(hospitalId);
      setHospital(null);
      setConfirmDelete(false);
      syncFormFromHospital(null);
      setSuccess("Hospital profile deleted.");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not delete hospital profile.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const statusInfo = hospital
    ? STATUS_META[hospital.verificationStatus] || STATUS_META.pending
    : null;

  return (
    <div ref={scopeRef} className="min-h-screen bg-canvas">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-brand uppercase">
              Provider Profile
            </p>
            <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-ink">
              Hospital profile
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Manage your hospital details and select the services patients can
              book.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {user?.role === "admin" ? (
              <Link
                href="/admin/providers"
                className="text-sm font-semibold text-ink-muted hover:text-ink"
              >
                Verification queue →
              </Link>
            ) : null}
            <Link
              href="/booking"
              className="text-sm font-semibold text-brand hover:text-brand-hover"
            >
              Incoming bookings →
            </Link>
          </div>
        </div>

        {authLoading || loading ? (
          <div className="mt-8 space-y-4">
            <div className="h-24 animate-pulse rounded-2xl border border-border-subtle bg-white" />
            <div className="h-72 animate-pulse rounded-2xl border border-border-subtle bg-white" />
          </div>
        ) : !user ? (
          <div className="mt-8 rounded-2xl border border-border-subtle bg-white p-10 text-center">
            <h2 className="font-heading text-lg font-semibold text-ink">
              Sign in to manage your hospital
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Hospital listings and service assignments require a hospital
              account.
            </p>
            <Link
              href="/login"
              className="mt-5 inline-flex rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              Sign in
            </Link>
          </div>
        ) : !canManage ? (
          <div className="mt-8 rounded-2xl border border-border-subtle bg-white p-10 text-center">
            <h2 className="font-heading text-lg font-semibold text-ink">
              Hospital account required
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Signed in as{" "}
              <span className="font-semibold text-ink">{user.role}</span>. Only
              hospital or admin accounts can manage a hospital profile.
            </p>
            <Link
              href="/providers?type=hospitals"
              className="mt-5 inline-flex rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              Browse hospitals
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {statusInfo ? (
              <section className="hospital-reveal flex flex-col justify-between gap-3 rounded-2xl border border-border-subtle bg-white p-5 sm:flex-row sm:items-center">
                <div>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusInfo.badgeClass}`}
                  >
                    {statusInfo.label}
                  </span>
                  <p className="mt-2 text-sm text-ink-muted">
                    {statusInfo.description}
                  </p>
                </div>
                {hospital.verificationStatus === "approved" ? (
                  <Link
                    href="/providers?type=hospitals"
                    className="shrink-0 rounded-xl border border-border-subtle bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-brand/40"
                  >
                    View public directory
                  </Link>
                ) : null}
              </section>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {error}
              </div>
            ) : null}

            {success ? (
              <div
                role="status"
                className="rounded-2xl border border-[#99F6E4] bg-brand-soft/60 px-4 py-3 text-sm text-brand"
              >
                {success}
              </div>
            ) : null}

            <section className="hospital-reveal glass-surface rounded-2xl p-6">
              <h2 className="font-heading text-lg font-semibold text-ink">
                {hospital
                  ? "Facility details & services"
                  : "Create hospital profile"}
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                {hospital
                  ? "Changes apply immediately to your listing and available booking services."
                  : "New hospitals start as pending until reviewed by an admin."}
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink">
                      Hospital name
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      placeholder="e.g., Swat Medical Complex"
                      className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink">
                      Address
                    </label>
                    <input
                      type="text"
                      required
                      value={form.address}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          address: e.target.value,
                        }))
                      }
                      placeholder="e.g., Saidu Sharif Road, Mingora, Swat"
                      className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <label className="block text-xs font-medium text-ink">
                      Offered services ({form.services.length} selected)
                    </label>
                    <input
                      type="search"
                      value={serviceSearch}
                      onChange={(e) => setServiceSearch(e.target.value)}
                      placeholder="Filter services by name or category..."
                      className="w-full rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs text-ink outline-none focus:border-brand sm:w-64"
                    />
                  </div>

                  {selectedServiceNames.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {selectedServiceNames.map((name) => (
                        <span
                          key={name}
                          className="rounded-lg border border-[#99F6E4] bg-brand-soft/70 px-2.5 py-0.5 text-xs font-medium text-brand"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-xs text-ink-muted">
                      Select at least one service so patients can book visits
                      with your hospital once approved.
                    </p>
                  )}

                  {filteredServices.length === 0 ? (
                    <div className="mt-3 rounded-xl border border-border-subtle bg-white p-4 text-center text-xs text-ink-muted">
                      {servicesCatalog.length === 0
                        ? "No active services available yet."
                        : "No services match that filter."}
                    </div>
                  ) : (
                    <div className="mt-3 grid max-h-64 gap-2 overflow-y-auto rounded-xl border border-border-subtle bg-white p-3 sm:grid-cols-2">
                      {filteredServices.map((svc) => {
                        const sid = String(svc._id || svc.id);
                        const checked = form.services.includes(sid);
                        return (
                          <label
                            key={sid}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-xs transition ${
                              checked
                                ? "border-brand bg-brand-soft/50 text-ink"
                                : "border-border-subtle bg-canvas/40 text-ink-muted hover:border-brand/40 hover:text-ink"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleService(sid)}
                              className="mt-0.5 accent-brand"
                            />
                            <span className="min-w-0">
                              <span className="block font-semibold text-ink">
                                {svc.name}
                              </span>
                              {svc.category ? (
                                <span className="block text-[11px] text-ink-muted">
                                  {svc.category}
                                </span>
                              ) : null}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#F1F5F9] pt-4">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
                  >
                    {saving
                      ? "Saving..."
                      : hospital
                        ? "Save changes"
                        : "Create hospital profile"}
                  </button>
                </div>
              </form>
            </section>

            {hospital ? (
              <section className="hospital-reveal flex flex-col justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50/40 p-5 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-heading text-sm font-semibold text-ink">
                    Delete hospital profile
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Removes this facility listing from the directory.
                  </p>
                </div>

                {confirmDelete ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleDelete}
                      className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                    >
                      {deleting ? "Deleting..." : "Confirm delete"}
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-lg border border-border-subtle bg-white px-3.5 py-2 text-xs font-semibold text-ink-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="shrink-0 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                  >
                    Delete profile
                  </button>
                )}
              </section>
            ) : null}
          </div>
        )}
      </main>
    </div>
  );
}
