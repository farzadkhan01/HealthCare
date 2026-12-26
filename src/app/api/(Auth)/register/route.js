import bcrypt from "bcryptjs";
import User from "@/app/models/User";
import apiHandler from "@/app/libs/apiHandler";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const ALLOWED_ROLES = ["patient", "professional", "hospital", "laboratory"];
const MAX_BCRYPT_BYTES = 72;
const BCRYPT_ROUNDS = 12;
const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 254;
const MIN_PHONE_LENGTH = 7;
const MAX_PHONE_LENGTH = 30;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s\-()]+$/;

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

  if (normalizedName.length > MAX_NAME_LENGTH) {
    return errorResponse(
      `Name cannot exceed ${MAX_NAME_LENGTH} characters.`,
      400,
    );
  }

  if (
    normalizedEmail.length > MAX_EMAIL_LENGTH ||
    !EMAIL_REGEX.test(normalizedEmail)
  ) {
    return errorResponse("Please provide a valid email address.", 400);
  }

  if (
    normalizedPhone.length < MIN_PHONE_LENGTH ||
    normalizedPhone.length > MAX_PHONE_LENGTH ||
    !PHONE_REGEX.test(normalizedPhone)
  ) {
    return errorResponse("Please provide a valid phone number.", 400);
  }

  if (password.length < 8) {
    return errorResponse("Password must be at least 8 characters long.", 400);
  }

  if (Buffer.byteLength(password, "utf8") > MAX_BCRYPT_BYTES) {
    return errorResponse("Password is too long.", 400);
  }

  if (!ALLOWED_ROLES.includes(role)) {
    return errorResponse("Invalid registration role.", 400);
  }

  const existingUser = await User.exists({ email: normalizedEmail });
  if (existingUser) {
    return errorResponse("An account with this email already exists.", 409);
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const user = await User.create({
    name: normalizedName,
    email: normalizedEmail,
    password: hashedPassword,
    phone: normalizedPhone,
    role,
  });

  const response = successResponse(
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

  response.headers.set("Cache-Control", "no-store");

  return response;
});
