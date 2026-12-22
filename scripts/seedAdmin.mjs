import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../src/app/models/User.js";

const { MONGODB_URL, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME, ADMIN_PHONE } =
  process.env;

if (!MONGODB_URL || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  throw new Error("Missing MONGODB_URL, ADMIN_EMAIL, or ADMIN_PASSWORD");
}

await mongoose.connect(MONGODB_URL);

const email = ADMIN_EMAIL.trim().toLowerCase();
const existing = await User.findOne({ email });

if (existing) {
  existing.role = "admin";
  await existing.save();
  console.log("Promoted existing user to admin:", email);
} else {
  const password = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await User.create({
    name: ADMIN_NAME || "Platform Admin",
    email,
    phone: ADMIN_PHONE || "0000000000",
    password,
    role: "admin",
  });
  console.log("Created admin user:", email);
}

await mongoose.disconnect();
