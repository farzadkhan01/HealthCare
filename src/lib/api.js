export class ApiError extends Error {
  constructor(message, { status = 500, retryAfter = null, data = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.retryAfter = retryAfter;
    this.data = data;
  }
}

function buildUrl(path, query) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (!query || typeof query !== "object") return cleanPath;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      params.set(key, String(value));
    }
  }

  const qs = params.toString();
  return qs ? `${cleanPath}?${qs}` : cleanPath;
}

export async function apiRequest(
  path,
  { method = "GET", body, query, headers = {}, signal } = {},
) {
  const url = buildUrl(path, query);
  const init = {
    method,
    credentials: "include",
    signal,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
  };

  if (body !== undefined) {
    init.body = typeof body === "string" ? body : JSON.stringify(body);
  }

  const res = await fetch(url, init);
  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json().catch(() => null)
    : null;

  if (!res.ok) {
    const retryHeader = res.headers.get("Retry-After");
    const retryAfter = retryHeader ? Number.parseInt(retryHeader, 10) : null;
    const message =
      data?.error ||
      data?.message ||
      (res.status === 401
        ? "Please sign in to continue."
        : res.status === 403
          ? "You do not have permission to perform this action."
          : res.status === 429
            ? "Too many requests. Please wait a moment and try again."
            : "Request failed.");

    throw new ApiError(message, {
      status: res.status,
      retryAfter: Number.isFinite(retryAfter) ? retryAfter : null,
      data,
    });
  }

  return data;
}

export const api = {
  get: (path, query, options) =>
    apiRequest(path, { ...options, method: "GET", query }),
  post: (path, body, options) =>
    apiRequest(path, { ...options, method: "POST", body }),
  patch: (path, body, options) =>
    apiRequest(path, { ...options, method: "PATCH", body }),
  delete: (path, options) => apiRequest(path, { ...options, method: "DELETE" }),
};
