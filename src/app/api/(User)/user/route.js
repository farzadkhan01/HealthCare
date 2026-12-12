import { NextResponse } from "next/server";
import User from "@/app/models/User";
import bcrypt from "bcryptjs";
import apiHandler from "@/app/libs/apiHandler";

export const POST = apiHandler(async (req) => {
  const { name, email, password, phone, role } = await req.json();

  // Validate required fields
  if (!name || !email || !password || !phone || !role) {
    return NextResponse.json(
      { message: "Please Provide all required fields." },
      { status: 400 },
    );
  }

  // Check if email already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return NextResponse.json(
      { message: "Email already Exist." },
      { status: 409 },
    );
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    phone,
    role,
  });

  return NextResponse.json(
    {
      status: "success",
      message: "User registered successfully.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    },
    { status: 201 },
  );
});
