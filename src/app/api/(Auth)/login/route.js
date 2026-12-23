import bcrypt from "bcryptjs";
import User from "@/app/models/User";
import apiHandler from "@/app/libs/apiHandler";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { createSession } from "@/app/libs/session";
import { setSessionCookie } from "@/app/libs/authCookies";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

export const POST = apiHandler(async (req) => {
  const limited = enforceModelRateLimit(req, "auth");
  if (limited) return limited;

  const body = await req.json();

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

  const user = await User.findOne({ email: normalizedEmail }).select(
    "+password",
  );

  if (!user) {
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

  setSessionCookie(response, token, expiresAt);

  return response;
});
