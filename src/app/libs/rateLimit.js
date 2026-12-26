import { errorResponse } from "@/app/libs/apiResponse";

const globalStore = globalThis.__rateLimitStore || new Map();
globalThis.__rateLimitStore = globalStore;

export const MODEL_RATE_LIMITS = {
  auth: { windowMs: 60_000, max: 15 },
  bookings: { windowMs: 60_000, max: 30 },
  reviews: { windowMs: 60_000, max: 20 },
  professionals: { windowMs: 60_000, max: 60 },
  hospitals: { windowMs: 60_000, max: 60 },
  laboratories: { windowMs: 60_000, max: 60 },
  services: { windowMs: 60_000, max: 120 },
  admin: { windowMs: 60_000, max: 60 },
  users: { windowMs: 60_000, max: 60 },
};

function getClientKey(req, userId) {
  if (userId) return `user:${userId}`;
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : "local";
  return `ip:${ip}`;
}

export function enforceModelRateLimit(req, model, userId = null) {
  const cfg = MODEL_RATE_LIMITS[model] || { windowMs: 60_000, max: 60 };
  const now = Date.now();
  const key = `${model}:${getClientKey(req, userId)}`;

  const current = globalStore.get(key);
  if (!current || now > current.resetAt) {
    globalStore.set(key, { count: 1, resetAt: now + cfg.windowMs });
    return null;
  }

  if (current.count >= cfg.max) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((current.resetAt - now) / 1000),
    );
    const res = errorResponse(
      `Too many requests for ${model}. Try again in ${retryAfterSec}s.`,
      429,
    );
    res.headers.set("Retry-After", String(retryAfterSec));
    return res;
  }

  current.count += 1;
  return null;
}
