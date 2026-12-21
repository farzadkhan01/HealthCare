import apiHandler from "@/app/libs/apiHandler";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import User from "@/app/models/User";
import bcrypt from "bcryptjs";

const allowedRoles = ["patient", "professional", "hospital", "laboratory"];
const MAX_BCRYPT_BYTES = 72;

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  // Ensure request body is an object
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return errorResponse("Invalid request body", 400);
  }

  const { name, email, phone, password, role } = body;

  // Validate required fields
  if (!name || !email || !password || !phone || !role) {
    return errorResponse("All fields are required.", 400);
  }

  // Validate fiest Types
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    typeof phone !== "string" ||
    typeof role !== "string"
  ) {
    return errorResponse("Invalid field vlaues.", 400);
  }

  // Normalize inputs
  const normalizeName = name.trim();
  const normalizeEmail = email.trim().toLocaleLowerCase();
  const normalizePhone = phone.trim();

  // Validate Empty String
  if (!normalizeName || !normalizeEmail || !normalizePhone) {
    return errorResponse("Fields cannot be empty.", 400);
  }

  // Basic Email Validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(normalizeEmail)) {
    return errorResponse("Please provide a vlaid email address.", 400);
  }

  if (typeof password !== "string") {
    return errorResponse("Password must be a string", 400);
  }

  // Validate password length
  if (password.length < 8) {
    return errorResponse("Password must be at least 8 characters long.", 400);
  }

  // bcrypt supports a maximum of 72 bytes
  if (Buffer.byteLength(password, "utf8") > MAX_BCRYPT_BYTES) {
    return errorResponse("Password is to long", 400);
  }

  // Never allow public admin registeration
  if (!allowedRoles.includes(role)) {
    return errorResponse("Invalid registeration role.", 400);
  }

  // hash password
  const hashedPassword = await bcrypt.hash(password, 12);

  // create User
  const user = await User.create({
    name: normalizeName,
    email: normalizeEmail,
    password: hashedPassword,
    phone: normalizePhone,
    role,
  });

  // Return only safe user information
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
