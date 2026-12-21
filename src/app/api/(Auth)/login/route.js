import bcrypt from "bcryptjs";
import User from "@/app/models/User";
import apiHandler from "@/app/libs/apiHandler";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { createSession } from "@/app/libs/session";
import { setSessionCookie } from "@/app/libs/authCookies";

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  // Valiadate request body
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return errorResponse("Invalid request body.", 400);
  }

  const { email, password } = body;

  // Validate required fields
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return errorResponse("Email and password are required.", 400);
  }

  const normalizeEmail = email.trim().toLowerCase();

  // find user and explicitly retrieve password hash
  const user = await User.findOne({ email: normalizeEmail }).select(
    "+password",
  );

  // Generic error prevents revealing wheater an email exists
  if (!user) {
    return errorResponse("Invalid email or password.", 400);
  }

  // Compare entered password with stored hash
  const isPasswordCorrect = await bcrypt.compare(password, user.password);

  if (!isPasswordCorrect) {
    return errorResponse("Invalid email or password.", 401);
  }

  // Create database session
  const { token, expiresAt } = await createSession(user._id);

  // Prepare safe response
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

  // Attach session cookie to response
  setSessionCookie(response, token, expiresAt);

  return response;
});
