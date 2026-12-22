import apiHandler from "@/app/libs/apiHandler";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { pickAllowedFields } from "@/app/libs/validators";
import User from "@/app/models/User";
import bcrypt from "bcryptjs";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  const userData = pickAllowedFields(body, [
    "name",
    "email",
    "password",
    "phone",
    "role",
  ]);

  const name = typeof userData.name === "string" ? userData.name.trim() : "";
  const email =
    typeof userData.email === "string"
      ? userData.email.trim().toLowerCase()
      : "";
  const phone = typeof userData.phone === "string" ? userData.phone.trim() : "";
  const password =
    typeof userData.password === "string" ? userData.password : "";
  const role = userData.role;

  if (!name || !email || !password || !phone || !role) {
    return errorResponse("Please provide all required fields.", 400);
  }

  if (!EMAIL_REGEX.test(email)) {
    return errorResponse("Please provide a valid email address.", 400);
  }

  const passwordBytes = Buffer.byteLength(password, "utf8");
  if (password.length < 8 || passwordBytes > 72) {
    return errorResponse(
      "Password must be at least 8 characters and at most 72 bytes.",
      400,
    );
  }

  // Prevent public admin registration
  const allowedRoles = ["patient", "hospital", "professional", "laboratory"];

  if (!allowedRoles.includes(role)) {
    return errorResponse("Invalid registration role.", 400);
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    name,
    email,
    phone,
    role,
    password: hashedPassword,
  });

  return successResponse(
    {
      message: "User registered successfully.",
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
