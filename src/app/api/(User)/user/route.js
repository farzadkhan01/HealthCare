import apiHandler from "@/app/libs/apiHandler";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { pickAllowedFields } from "@/app/libs/validators";
import User from "@/app/models/User";
import bcrypt from "bcryptjs";

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  const userData = pickAllowedFields(body, [
    "name",
    "email",
    "password",
    "phone",
    "role",
  ]);

  const { name, email, password, phone, role } = userData;

  if (!name || !email || !password || !phone || !role) {
    return errorResponse("Please provide all required fields.", 400);
  }

  // Prevent public admin registration
  const allowedRoles = ["patient", "hospital", "professional", "laboratory"];

  if (!allowedRoles.includes(role)) {
    return errorResponse("Invalid registration role.", 400);
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    ...userData,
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
