import crypto from "crypto";
import bcrypt from "bcryptjs";
import User from "@/app/models/User";
import apiHandler from "@/app/libs/apiHandler";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { createSession } from "@/app/libs/session";
import { setSessionCookie } from "@/app/libs/authCookies";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const MAX_EMAIL_LENGTH = 254;
const MAX_BCRYPT_BYTES = 72;
const BCRYPT_ROUNDS = 12;

function getDummyPasswordHash() {
  if (!globalThis.__dummyPasswordHashPromise) {
    const randomValue = crypto.randomBytes(24).toString("hex");
    globalThis.__dummyPasswordHashPromise = bcrypt.hash(
      randomValue,
      BCRYPT_ROUNDS,
    );
  }
  return globalThis.__dummyPasswordHashPromise;
}

export const POST = apiHandler(async (req) => {
  const limited = enforceModelRateLimit(req, "auth");
  if (limited) return limited;

  let body;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid JSON request body.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return errorResponse("Invalid request body.", 400);
  }

  const { email, password } = body;

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return errorResponse("Email and password are required.", 400);
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (
    normalizedEmail.length > MAX_EMAIL_LENGTH ||
    Buffer.byteLength(password, "utf8") > MAX_BCRYPT_BYTES
  ) {
    return errorResponse("Invalid email or password.", 401);
  }

  const user = await User.findOne({ email: normalizedEmail }).select(
    "+password",
  );

  if (!user) {
    const dummyHash = await getDummyPasswordHash();
    await bcrypt.compare(password, dummyHash);
    return errorResponse("Invalid email or password.", 401);
  }

  const isPasswordCorrect = await bcrypt.compare(password, user.password);

  if (!isPasswordCorrect) {
    return errorResponse("Invalid email or password.", 401);
  }

  const { token, expiresAt } = await createSession(user._id);

  const response = successResponse({
    message: "Login successful",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  });

  response.headers.set("Cache-Control", "no-store");
  setSessionCookie(response, token, expiresAt);

  return response;
});
