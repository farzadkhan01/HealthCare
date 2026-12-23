import apiHandler from "@/app/libs/apiHandler";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import User from "@/app/models/User";
import bcrypt from "bcryptjs";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const allowedRoles = ["patient", "professional", "hospital", "laboratory"];
const MAX_BCRYPT_BYTES = 72;

export const POST = apiHandler(async (req) => {
  const limited = enforceModelRateLimit(req, "auth");
  if (limited) return limited;

  const body = await req.json();

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return errorResponse("Invalid request body.", 400);
  }

  const { name, email, phone, password, role } = body;

  if (!name || !email || !password || !phone || !role) {
    return errorResponse("All fields are required.", 400);
  }

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    typeof phone !== "string" ||
    typeof role !== "string"
  ) {
    return errorResponse("Invalid field values.", 400);
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPhone = phone.trim();

  if (!normalizedName || !normalizedEmail || !normalizedPhone) {
    return errorResponse("Fields cannot be empty.", 400);
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalizedEmail)) {
    return errorResponse("Please provide a valid email address.", 400);
  }

  if (password.length < 8) {
    return errorResponse("Password must be at least 8 characters long.", 400);
  }

  if (Buffer.byteLength(password, "utf8") > MAX_BCRYPT_BYTES) {
    return errorResponse("Password is too long.", 400);
  }

  if (!allowedRoles.includes(role)) {
    return errorResponse("Invalid registration role.", 400);
  }

  const existingUser = await User.exists({ email: normalizedEmail });
  if (existingUser) {
    return errorResponse("An account with this email already exists.", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    name: normalizedName,
    email: normalizedEmail,
    password: hashedPassword,
    phone: normalizedPhone,
    role,
  });

  return successResponse(
    {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    },
    201,
  );
});
