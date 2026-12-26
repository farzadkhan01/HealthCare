"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/components/AuthProvider";
import { api, ApiError } from "@/lib/api";
import { useGsapContext } from "@/hooks/useGsapContext";

const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

const STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  accepted: "bg-brand-soft text-brand border-[#99F6E4]",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};

const PROVIDER_ROLES = ["professional", "hospital", "laboratory"];

function normalizeProviderType(raw) {
  const value = String(raw || "")
    .trim()
    .toLowerCase();
  if (value === "hospital" || value === "hospitals") return "hospital";
  if (value === "laboratory" || value === "laboratories") return "laboratory";
  return "professional";
}

function toPluralProviderType(singular) {
  if (singular === "hospital") return "hospitals";
  if (singular === "laboratory") return "laboratories";
  return "professionals";
}

function extractProviders(data, pluralType) {
  const candidates =
    data?.[pluralType] ??
    data?.providers ??
    data?.items ??
    data?.data?.[pluralType] ??
    data?.data ??
    [];
  return Array.isArray(candidates) ? candidates : [];
}

function getProviderLabel(provider, singularType) {
  if (singularType === "professional") {
    return provider?.user?.name || provider?.name || "Doctor";
  }
  return provider?.name || provider?.user?.name || "Healthcare Facility";
}

function getProviderMeta(provider, singularType) {
  if (singularType === "professional") {
    return provider?.specialization || provider?.qualification || "";
  }
  return provider?.address || "";
}

function toDatetimeLocalValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

async function deleteBookingRequest(id) {
  if (typeof api.delete === "function") {
    return api.delete(`/api/booking/${id}`);
  }
  const res = await fetch(`/api/booking/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data?.message || data?.error || "Could not delete booking.",
      res.status,
    );
  }
  return data;
}

function BookingsContent() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const role = user?.role || "";
  const isPatient = role === "patient";
  const isAdmin = role === "admin";
  const isProvider = PROVIDER_ROLES.includes(role);

  const prefillProviderId = searchParams.get("providerId") || "";
  const prefillProviderTypeRaw = searchParams.get("providerType") || "";
  const prefillServiceId = searchParams.get("service") || "";

  const [bookings, setBookings] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all");
  const [providerTypeFilter, setProviderTypeFilter] = useState("all");
  const [sort, setSort] = useState("-createdAt");
  const [page, setPage] = useState(1);
  const limit = 10;

  const [providers, setProviders] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    providerType: normalizeProviderType(prefillProviderTypeRaw),
    providerId: prefillProviderId,
    service: prefillServiceId,
    bookingDate: "",
    address: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ bookingDate: "", address: "" });
  const [editSubmitting, setEditSubmitting] = useState(false);

  const [reviewingId, setReviewingId] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const requestIdRef = useRef(0);

  useEffect(() => {
    if (!prefillProviderId && !prefillProviderTypeRaw && !prefillServiceId) {
      return;
    }
    setForm((prev) => ({
      ...prev,
      providerType: prefillProviderTypeRaw
        ? normalizeProviderType(prefillProviderTypeRaw)
        : prev.providerType,
      providerId: prefillProviderId || prev.providerId,
      service: prefillServiceId || prev.service,
    }));
  }, [prefillProviderId, prefillProviderTypeRaw, prefillServiceId]);

  useEffect(() => {
    if (authLoading || !user || !isPatient) {
      setServices([]);
      return;
    }

    let active = true;
    api
      .get("/api/services", { limit: 100, page: 1 })
      .then((data) => {
        if (!active) return;
        const list = data?.services ?? data?.items ?? data?.data ?? [];
        setServices(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setServices([]);
      });

    return () => {
      active = false;
    };
  }, [authLoading, user, isPatient]);

  useEffect(() => {
    if (authLoading || !user || !isPatient) {
      setProviders([]);
      setLoadingProviders(false);
      return;
    }

    let active = true;
    const pluralType = toPluralProviderType(form.providerType);
    setLoadingProviders(true);

    api
      .get("/api/providers", { type: pluralType, limit: 100, page: 1 })
      .then((data) => {
        if (!active) return;
        setProviders(extractProviders(data, pluralType));
      })
      .catch((err) => {
        if (!active) return;
        setProviders([]);
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not load approved providers.",
        );
      })
      .finally(() => {
        if (active) setLoadingProviders(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, user, isPatient, form.providerType]);

  const selectedProvider = useMemo(
    () =>
      providers.find(
        (p) => String(p._id || p.id) === String(form.providerId),
      ) || null,
    [providers, form.providerId],
  );

  const availableServices = useMemo(() => {
    if (!selectedProvider || !Array.isArray(selectedProvider.services)) {
      return services;
    }

    const offeredIds = new Set(
      selectedProvider.services.map((s) =>
        String(typeof s === "object" && s !== null ? s._id || s.id : s),
      ),
    );

    const matchedFromCatalog = services.filter((s) =>
      offeredIds.has(String(s._id || s.id)),
    );
    if (matchedFromCatalog.length > 0) return matchedFromCatalog;

    return selectedProvider.services.filter(
      (s) => typeof s === "object" && s !== null && s.name,
    );
  }, [selectedProvider, services]);

  const loadBookings = useCallback(async () => {
    if (!user) {
      setBookings([]);
      setTotal(0);
      setTotalPages(1);
      setLoading(false);
      return;
    }

    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError("");

    try {
      const query = {
        page,
        limit,
        sort,
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
        ...(isAdmin && providerTypeFilter !== "all"
          ? { providerType: providerTypeFilter }
          : {}),
      };

      const data = await api.get("/api/bookings", query);
      if (reqId !== requestIdRef.current) return;

      const list = data?.bookings ?? data?.items ?? data?.data ?? [];
      setBookings(Array.isArray(list) ? list : []);
      setTotal(typeof data?.total === "number" ? data.total : list.length);
      setTotalPages(Math.max(1, data?.totalPages ?? 1));
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      if (err instanceof ApiError && err.status === 429 && err.retryAfter) {
        setError(`${err.message} Try again in ${err.retryAfter}s.`);
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not load your bookings.",
        );
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [user, isAdmin, statusFilter, providerTypeFilter, sort, page, limit]);

  useEffect(() => {
    if (!authLoading) loadBookings();
  }, [authLoading, loadBookings]);

  const scopeRef = useGsapContext(
    (gsap, _ST, { prefersReduced }) => {
      if (prefersReduced || loading || bookings.length === 0) return;
      gsap.fromTo(
        ".booking-card",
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
    [loading, bookings.length, statusFilter, providerTypeFilter, page, sort],
  );

  async function handleCreateBooking(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (
      !form.providerId ||
      !form.service ||
      !form.bookingDate ||
      !form.address.trim()
    ) {
      setError("Please select a provider, service, date, and address.");
      return;
    }

    setSubmitting(true);
    try {
      const parsedDate = new Date(form.bookingDate);
      const payload = {
        [form.providerType]: form.providerId,
        service: form.service,
        bookingDate: Number.isNaN(parsedDate.getTime())
          ? form.bookingDate
          : parsedDate.toISOString(),
        address: form.address.trim(),
      };

      await api.post("/api/booking", payload);
      setSuccess("Booking request submitted.");
      setForm((prev) => ({
        ...prev,
        service: "",
        bookingDate: "",
        address: "",
      }));
      setPage(1);
      await loadBookings();
    } catch (err) {
      if (err instanceof ApiError && err.status === 429 && err.retryAfter) {
        setError(`${err.message} Try again in ${err.retryAfter}s.`);
      } else {
        setError(err?.message || "Could not create booking.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id, nextStatus) {
    setError("");
    setSuccess("");
    setBusyId(id);

    try {
      await api.patch(`/api/booking/${id}`, { status: nextStatus });
      setSuccess(`Booking marked as ${nextStatus}.`);
      await loadBookings();
    } catch (err) {
      setError(err?.message || `Could not update booking to ${nextStatus}.`);
    } finally {
      setBusyId("");
    }
  }

  function startEdit(booking) {
    const id = booking._id || booking.id;
    setReviewingId(null);
    setConfirmDeleteId("");
    if (editingId === id) {
      setEditingId(null);
      return;
    }
    setEditingId(id);
    setEditForm({
      bookingDate: toDatetimeLocalValue(booking.bookingDate),
      address: booking.address || "",
    });
  }

  async function handleSaveEdit(e, id) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!editForm.bookingDate || !editForm.address.trim()) {
      setError("Please provide both a valid date and address.");
      return;
    }

    setEditSubmitting(true);
    try {
      const parsedDate = new Date(editForm.bookingDate);
      await api.patch(`/api/booking/${id}`, {
        bookingDate: Number.isNaN(parsedDate.getTime())
          ? editForm.bookingDate
          : parsedDate.toISOString(),
        address: editForm.address.trim(),
      });
      setSuccess("Booking details updated.");
      setEditingId(null);
      await loadBookings();
    } catch (err) {
      setError(err?.message || "Could not update booking details.");
    } finally {
      setEditSubmitting(false);
    }
  }

  async function handleDelete(id) {
    setError("");
    setSuccess("");
    setBusyId(id);

    try {
      await deleteBookingRequest(id);
      setSuccess("Booking deleted.");
      setConfirmDeleteId("");
      await loadBookings();
    } catch (err) {
      setError(err?.message || "Could not delete booking.");
    } finally {
      setBusyId("");
    }
  }

  async function handleReviewSubmit(e, booking) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setReviewSubmitting(true);

    const providerObj =
      booking.professional || booking.hospital || booking.laboratory;
    const providerType = booking.professional
      ? "professional"
      : booking.hospital
        ? "hospital"
        : "laboratory";

    try {
      await api.post("/api/reviews", {
        bookingId: booking._id || booking.id,
        [providerType]:
          typeof providerObj === "object" ? providerObj?._id : providerObj,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment.trim(),
      });
      setSuccess("Thank you—your review has been posted.");
      setReviewingId(null);
      setReviewForm({ rating: 5, comment: "" });
      await loadBookings();
    } catch (err) {
      setError(err?.message || "Could not submit review.");
    } finally {
      setReviewSubmitting(false);
    }
  }

  const pageHeading = isProvider
    ? "Incoming bookings"
    : isAdmin
      ? "All bookings"
      : "My bookings";

  const pageSubtitle = isProvider
    ? "Accept or reject new appointment requests and mark completed visits."
    : isAdmin
      ? "Monitor bookings across doctors, hospitals, and laboratories in Swat."
      : "Schedule a new visit, update pending requests, or review completed care.";

  return (
    <div ref={scopeRef} className="min-h-screen bg-canvas">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-brand uppercase">
              {isProvider
                ? "Provider Workspace"
                : isAdmin
                  ? "Admin Overview"
                  : "Appointments & Labs"}
            </p>
            <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-ink">
              {pageHeading}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">{pageSubtitle}</p>
          </div>

          <div className="flex items-center gap-4">
            {user && !authLoading ? (
              <p className="tabular-metrics text-sm font-medium text-ink-muted">
                {loading ? "Loading..." : `${total} total`}
              </p>
            ) : null}
            <Link
              href="/providers"
              className="text-sm font-semibold text-brand hover:text-brand-hover"
            >
              Browse providers →
            </Link>
          </div>
        </div>

        {authLoading ? (
          <div className="mt-8 h-48 animate-pulse rounded-2xl border border-border-subtle bg-white" />
        ) : !user ? (
          <div className="mt-8 rounded-2xl border border-border-subtle bg-white p-10 text-center">
            <h2 className="font-heading text-lg font-semibold text-ink">
              Sign in to manage bookings
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Your appointments and verified reviews are tied to your account.
            </p>
            <Link
              href="/login"
              className="mt-5 inline-flex rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              Sign in
            </Link>
          </div>
        ) : (
          <div
            className={`mt-8 grid gap-8 ${isPatient ? "lg:grid-cols-5" : ""}`}
          >
            {isPatient ? (
              <section className="glass-surface h-fit rounded-2xl p-6 lg:col-span-2">
                <h2 className="font-heading text-lg font-semibold text-ink">
                  Book a visit
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Choose a verified provider by name and pick an offered
                  service.
                </p>

                <form onSubmit={handleCreateBooking} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink">
                      Provider type
                    </label>
                    <select
                      value={form.providerType}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          providerType: e.target.value,
                          providerId: "",
                          service: "",
                        }))
                      }
                      className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
                    >
                      <option value="professional">Doctor / Specialist</option>
                      <option value="hospital">Hospital</option>
                      <option value="laboratory">Laboratory</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink">
                      Select provider
                    </label>
                    <select
                      required
                      disabled={loadingProviders}
                      value={form.providerId}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          providerId: e.target.value,
                          service: "",
                        }))
                      }
                      className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft disabled:opacity-60"
                    >
                      <option value="">
                        {loadingProviders
                          ? "Loading providers..."
                          : providers.length === 0
                            ? "No verified providers available"
                            : "Choose a provider..."}
                      </option>
                      {providers.map((p) => {
                        const pid = String(p._id || p.id);
                        const label = getProviderLabel(p, form.providerType);
                        const meta = getProviderMeta(p, form.providerType);
                        return (
                          <option key={pid} value={pid}>
                            {meta ? `${label} — ${meta}` : label}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink">
                      Service
                    </label>
                    <select
                      required
                      disabled={
                        !form.providerId || availableServices.length === 0
                      }
                      value={form.service}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          service: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft disabled:opacity-60"
                    >
                      <option value="">
                        {!form.providerId
                          ? "Choose a provider first..."
                          : availableServices.length === 0
                            ? "No services listed for this provider"
                            : "Select a service..."}
                      </option>
                      {availableServices.map((svc) => {
                        const sid = String(svc._id || svc.id);
                        return (
                          <option key={sid} value={sid}>
                            {svc.name}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink">
                      Preferred date &amp; time
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={form.bookingDate}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          bookingDate: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink">
                      Address
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={form.address}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          address: e.target.value,
                        }))
                      }
                      placeholder="Street, area, Mingora / Swat"
                      className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || availableServices.length === 0}
                    className="w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
                  >
                    {submitting ? "Submitting..." : "Confirm booking request"}
                  </button>
                </form>
              </section>
            ) : null}

            <section
              className={`space-y-4 ${isPatient ? "lg:col-span-3" : ""}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {STATUS_FILTERS.map((tab) => {
                    const active = statusFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => {
                          setStatusFilter(tab.key);
                          setPage(1);
                        }}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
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
                  {isAdmin ? (
                    <select
                      value={providerTypeFilter}
                      onChange={(e) => {
                        setProviderTypeFilter(e.target.value);
                        setPage(1);
                      }}
                      className="rounded-xl border border-border-subtle bg-white px-3 py-1.5 text-xs font-medium text-ink outline-none focus:border-brand"
                    >
                      <option value="all">All types</option>
                      <option value="professional">Doctors</option>
                      <option value="hospital">Hospitals</option>
                      <option value="laboratory">Laboratories</option>
                    </select>
                  ) : null}

                  <select
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value);
                      setPage(1);
                    }}
                    className="rounded-xl border border-border-subtle bg-white px-3 py-1.5 text-xs font-medium text-ink outline-none focus:border-brand"
                  >
                    <option value="-createdAt">Newest requested</option>
                    <option value="bookingDate">Visit date (soonest)</option>
                    <option value="-bookingDate">Visit date (latest)</option>
                    <option value="status">Status</option>
                  </select>
                </div>
              </div>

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

              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-32 animate-pulse rounded-2xl border border-border-subtle bg-white"
                    />
                  ))}
                </div>
              ) : bookings.length === 0 ? (
                <div className="rounded-2xl border border-border-subtle bg-white p-10 text-center">
                  <p className="font-heading text-base font-semibold text-ink">
                    No bookings found
                  </p>
                  <p className="mt-1 text-sm text-ink-muted">
                    {statusFilter !== "all"
                      ? "Try clearing the status filter to see all bookings."
                      : isPatient
                        ? "Pick a verified doctor, hospital, or lab to schedule your first visit."
                        : "Incoming appointment requests will appear here."}
                  </p>
                </div>
              ) : (
                bookings.map((booking) => {
                  const id = booking._id || booking.id;
                  const status = booking.status || "pending";
                  const isBusy = busyId === id;
                  const badgeClass =
                    STATUS_STYLES[status] ||
                    "bg-[#F1F5F9] text-ink-muted border-border-subtle";

                  const providerObj =
                    booking.professional ||
                    booking.hospital ||
                    booking.laboratory;
                  const providerTypeLabel = booking.professional
                    ? "Doctor / Specialist"
                    : booking.hospital
                      ? "Hospital"
                      : booking.laboratory
                        ? "Laboratory"
                        : "Provider";
                  const providerName = booking.professional
                    ? booking.professional?.user?.name ||
                      booking.professional?.name ||
                      "Doctor"
                    : providerObj?.name ||
                      providerObj?.user?.name ||
                      "Healthcare Provider";
                  const patientName =
                    typeof booking.patient === "object" &&
                    booking.patient !== null
                      ? booking.patient.name || "Patient"
                      : "Patient";
                  const patientContact =
                    typeof booking.patient === "object" &&
                    booking.patient !== null
                      ? booking.patient.email || booking.patient.phone || ""
                      : "";
                  const serviceName = booking.service?.name || "";

                  const cardTitle = isProvider ? patientName : providerName;
                  const cardSubtitle = isProvider
                    ? [serviceName || providerTypeLabel, patientContact]
                        .filter(Boolean)
                        .join(" · ")
                    : [
                        providerTypeLabel,
                        serviceName,
                        isAdmin ? `Patient: ${patientName}` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ");

                  return (
                    <article
                      key={id}
                      className="booking-card rounded-2xl border border-border-subtle bg-white p-5 shadow-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-heading text-base font-semibold text-ink">
                            {cardTitle}
                          </h3>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {cardSubtitle}
                          </p>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeClass}`}
                        >
                          {status}
                        </span>
                      </div>

                      <p className="tabular-metrics mt-3 text-sm text-ink-muted">
                        {booking.bookingDate
                          ? new Date(booking.bookingDate).toLocaleString()
                          : "Time to be confirmed"}
                      </p>

                      {booking.address ? (
                        <p className="mt-1.5 text-xs text-[#64748B]">
                          {booking.address}
                        </p>
                      ) : null}

                      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#F1F5F9] pt-3">
                        {(isProvider || isAdmin) && status === "pending" ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(id, "accepted")}
                              className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
                            >
                              {isBusy ? "Updating..." : "Accept"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(id, "rejected")}
                              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                            >
                              Reject
                            </button>
                          </>
                        ) : null}

                        {(isProvider || isAdmin) && status === "accepted" ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleStatusChange(id, "completed")
                              }
                              className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
                            >
                              {isBusy ? "Updating..." : "Mark completed"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleStatusChange(id, "cancelled")
                              }
                              className="text-xs font-semibold text-ink-muted hover:text-rose-600 disabled:opacity-60"
                            >
                              Cancel
                            </button>
                          </>
                        ) : null}

                        {isPatient && status === "pending" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startEdit(booking)}
                            className="text-xs font-semibold text-brand hover:text-brand-hover"
                          >
                            {editingId === id
                              ? "Close edit"
                              : "Edit date / address"}
                          </button>
                        ) : null}

                        {isPatient &&
                        (status === "pending" || status === "accepted") ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(id, "cancelled")}
                            className="text-xs font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-60"
                          >
                            Cancel booking
                          </button>
                        ) : null}

                        {isPatient && status === "completed" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setConfirmDeleteId("");
                              setReviewingId((prev) =>
                                prev === id ? null : id,
                              );
                            }}
                            className="text-xs font-semibold text-brand hover:text-brand-hover"
                          >
                            {reviewingId === id
                              ? "Close review"
                              : "Leave a review"}
                          </button>
                        ) : null}

                        {isPatient || isAdmin ? (
                          confirmDeleteId === id ? (
                            <div className="ml-auto flex items-center gap-2">
                              <span className="text-xs text-ink-muted">
                                Delete permanently?
                              </span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDelete(id)}
                                className="text-xs font-semibold text-rose-700 hover:underline disabled:opacity-60"
                              >
                                {isBusy ? "Deleting..." : "Confirm"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId("")}
                                className="text-xs font-medium text-ink-muted hover:text-ink"
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setEditingId(null);
                                setReviewingId(null);
                                setConfirmDeleteId(id);
                              }}
                              className="ml-auto text-xs font-medium text-[#64748B] hover:text-rose-600 disabled:opacity-60"
                            >
                              Delete
                            </button>
                          )
                        ) : null}
                      </div>

                      {editingId === id ? (
                        <form
                          onSubmit={(e) => handleSaveEdit(e, id)}
                          className="mt-4 space-y-3 rounded-xl border border-border-subtle bg-canvas p-4"
                        >
                          <div>
                            <label className="mb-1 block text-xs font-medium text-ink">
                              New date &amp; time
                            </label>
                            <input
                              type="datetime-local"
                              required
                              value={editForm.bookingDate}
                              onChange={(e) =>
                                setEditForm((prev) => ({
                                  ...prev,
                                  bookingDate: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-border-subtle bg-white px-3 py-2 text-xs outline-none focus:border-brand"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-ink">
                              Address
                            </label>
                            <textarea
                              rows={2}
                              required
                              value={editForm.address}
                              onChange={(e) =>
                                setEditForm((prev) => ({
                                  ...prev,
                                  address: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-border-subtle bg-white px-3 py-2 text-xs outline-none focus:border-brand"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={editSubmitting}
                            className="rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
                          >
                            {editSubmitting ? "Saving..." : "Save changes"}
                          </button>
                        </form>
                      ) : null}

                      {reviewingId === id ? (
                        <form
                          onSubmit={(e) => handleReviewSubmit(e, booking)}
                          className="mt-4 space-y-3 rounded-xl border border-border-subtle bg-canvas p-4"
                        >
                          <div className="flex items-center gap-3">
                            <label className="text-xs font-medium text-ink">
                              Rating
                            </label>
                            <select
                              value={reviewForm.rating}
                              onChange={(e) =>
                                setReviewForm((prev) => ({
                                  ...prev,
                                  rating: e.target.value,
                                }))
                              }
                              className="rounded-lg border border-border-subtle bg-white px-2.5 py-1 text-xs"
                            >
                              {[5, 4, 3, 2, 1].map((n) => (
                                <option key={n} value={n}>
                                  {n} ★
                                </option>
                              ))}
                            </select>
                          </div>
                          <textarea
                            rows={2}
                            required
                            value={reviewForm.comment}
                            onChange={(e) =>
                              setReviewForm((prev) => ({
                                ...prev,
                                comment: e.target.value,
                              }))
                            }
                            placeholder="Share your experience with this provider..."
                            className="w-full rounded-lg border border-border-subtle bg-white px-3 py-2 text-xs outline-none focus:border-brand"
                          />
                          <button
                            type="submit"
                            disabled={reviewSubmitting}
                            className="rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
                          >
                            {reviewSubmitting ? "Posting..." : "Submit review"}
                          </button>
                        </form>
                      ) : null}
                    </article>
                  );
                })
              )}

              {totalPages > 1 ? (
                <div className="flex items-center justify-between pt-2">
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
              ) : null}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default function BookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas">
          <Navbar />
        </div>
      }
    >
      <BookingsContent />
    </Suspense>
  );
}
