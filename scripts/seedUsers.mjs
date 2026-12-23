import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../src/app/models/User.js";

const { MONGODB_URL } = process.env;
if (!MONGODB_URL) throw new Error("Missing MONGODB_URL");

const SHARED_PASSWORD = process.env.SEED_USER_PASSWORD || "testpassword";
const passwordHash = await bcrypt.hash(SHARED_PASSWORD, 12);

const USERS = [
  // Patients
  {
    name: "Bilal Ahmad",
    email: "bilal.patient@swatcare.pk",
    phone: "03015550101",
    role: "patient",
  },
  {
    name: "Ayesha Khan",
    email: "ayesha.patient@swatcare.pk",
    phone: "03015550102",
    role: "patient",
  },
  {
    name: "Usman Tariq",
    email: "usman.patient@swatcare.pk",
    phone: "03015550103",
    role: "patient",
  },

  // Professionals
  {
    name: "Dr. Kamran Yousafzai",
    email: "kamran.doc@swatcare.pk",
    phone: "03025550201",
    role: "professional",
  },
  {
    name: "Dr. Sana Gul",
    email: "sana.doc@swatcare.pk",
    phone: "03025550202",
    role: "professional",
  },
  {
    name: "Tariq Mehmood (PT)",
    email: "tariq.pt@swatcare.pk",
    phone: "03025550203",
    role: "professional",
  },

  // Hospitals
  {
    name: "Swat Valley Medical Admin",
    email: "swatvalley.hosp@swatcare.pk",
    phone: "03035550301",
    role: "hospital",
  },
  {
    name: "Mingora General Care Admin",
    email: "mingoracare.hosp@swatcare.pk",
    phone: "03035550302",
    role: "hospital",
  },

  // Laboratories
  {
    name: "Al-Shifa Diagnostics Admin",
    email: "alshifa.lab@swatcare.pk",
    phone: "03045550401",
    role: "laboratory",
  },
  {
    name: "Saidu Reference Lab Admin",
    email: "saidulab.lab@swatcare.pk",
    phone: "03045550402",
    role: "laboratory",
  },
];

await mongoose.connect(MONGODB_URL);

for (const u of USERS) {
  const email = u.email.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (!existing) {
    await User.create({ ...u, email, password: passwordHash });
  }
}

console.log(`Ensured ${USERS.length} users (password: ${SHARED_PASSWORD}).`);
await mongoose.disconnect();
