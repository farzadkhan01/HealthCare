import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../src/app/models/User.js";
import Service from "../src/app/models/Service.js";
import Professional from "../src/app/models/Professional.js";
import Hospital from "../src/app/models/Hospital.js";
import Laboratory from "../src/app/models/Laboratory.js";
import Booking from "../src/app/models/Booking.js";
import Review from "../src/app/models/Review.js";

const { MONGODB_URL } = process.env;
if (!MONGODB_URL) throw new Error("Missing MONGODB_URL");

const TARGET = 20;
const PASSWORD_HASH = await bcrypt.hash("testpassword", 12);

const SWAT_AREAS = [
  "Mingora",
  "Saidu Sharif",
  "Rahimabad",
  "Naway Kalay",
  "Amankot",
  "Fizagat",
  "Barikot",
  "Khwazakhela",
  "Matta",
  "Charbagh",
];

const CATEGORIES = [
  "consultation",
  "laboratory",
  "imaging",
  "therapy",
  "diagnostic",
  "home-care",
];

await mongoose.connect(MONGODB_URL);

// 1. SERVICES (top up to >= 20)
const baseServices = [
  {
    name: "General Physician Consultation",
    category: "consultation",
    isActive: true,
  },
  { name: "Cardiology Consultation", category: "consultation", isActive: true },
  { name: "Pediatrics & Child Care", category: "consultation", isActive: true },
  { name: "Gynecology & Obstetrics", category: "consultation", isActive: true },
  {
    name: "Orthopedics Consultation",
    category: "consultation",
    isActive: true,
  },
  {
    name: "Dermatology Consultation",
    category: "consultation",
    isActive: true,
  },
  { name: "ENT Consultation", category: "consultation", isActive: true },
  { name: "Ophthalmology Checkup", category: "consultation", isActive: true },
  { name: "Neurology Consultation", category: "consultation", isActive: true },
  { name: "Urology Consultation", category: "consultation", isActive: true },
  {
    name: "Complete Blood Count (CBC)",
    category: "laboratory",
    isActive: true,
  },
  {
    name: "HbA1c & Fasting Blood Sugar",
    category: "laboratory",
    isActive: true,
  },
  { name: "Lipid Profile", category: "laboratory", isActive: true },
  {
    name: "Liver Function Tests (LFT)",
    category: "laboratory",
    isActive: true,
  },
  {
    name: "Kidney Function Tests (RFT)",
    category: "laboratory",
    isActive: true,
  },
  {
    name: "Thyroid Panel (TSH, T3, T4)",
    category: "laboratory",
    isActive: true,
  },
  { name: "Digital X-Ray", category: "imaging", isActive: true },
  { name: "Ultrasound Abdomen & Pelvis", category: "imaging", isActive: true },
  { name: "ECG (Electrocardiogram)", category: "imaging", isActive: true },
  {
    name: "Physiotherapy & Rehabilitation",
    category: "therapy",
    isActive: true,
  },
  { name: "Home Nursing & Wound Care", category: "home-care", isActive: true },
  { name: "Dengue NS1 & CBC Panel", category: "diagnostic", isActive: true },
];

for (const svc of baseServices) {
  await Service.findOneAndUpdate(
    { name: svc.name },
    { $setOnInsert: svc },
    { upsert: true },
  );
}

let allServices = await Service.find({}).lean();
for (let i = allServices.length + 1; allServices.length < TARGET; i++) {
  const name = `Swat Health Service #${i}`;
  await Service.findOneAndUpdate(
    { name },
    {
      $setOnInsert: {
        name,
        category: CATEGORIES[i % CATEGORIES.length],
        isActive: true,
      },
    },
    { upsert: true },
  );
  allServices = await Service.find({}).lean();
}

const serviceIds = allServices.map((s) => s._id);

// Helper to ensure enough users of a given role
async function ensureRoleUsers(role, prefix, minCount) {
  const existing = await User.find({ role }).lean();
  const needed = Math.max(0, minCount - existing.length);
  for (let i = 1; i <= needed; i++) {
    const idx = existing.length + i;
    const email = `${prefix}.seed${idx}@swatcare.pk`;
    await User.findOneAndUpdate(
      { email },
      {
        $setOnInsert: {
          name: `Seed ${role[0].toUpperCase() + role.slice(1)} ${idx}`,
          email,
          phone: `030${String((idx % 9) + 1)}555${String(1000 + idx).slice(-4)}`,
          password: PASSWORD_HASH,
          role,
        },
      },
      { upsert: true },
    );
  }
  return User.find({ role }).lean();
}

// 2. USERS (top up to >= 20 total, with enough provider users for 20 each)
const patientUsers = await ensureRoleUsers("patient", "patient", 24);
const profUsers = await ensureRoleUsers("professional", "prof", 22);
const hospUsers = await ensureRoleUsers("hospital", "hosp", 22);
const labUsers = await ensureRoleUsers("laboratory", "lab", 22);

// 3. PROFESSIONALS (top up to >= 20)
const statuses = ["approved", "pending", "rejected"];
for (let i = 0; i < profUsers.length; i++) {
  const u = profUsers[i];
  const exists = await Professional.findOne({ user: u._id }).lean();
  if (!exists) {
    await Professional.create({
      user: u._id,
      specialization: allServices[i % allServices.length].name,
      qualification: i % 2 === 0 ? "MBBS, FCPS" : "DPT, MS-MSK",
      experience: 2 + (i % 12),
      services: [
        serviceIds[i % serviceIds.length],
        serviceIds[(i + 1) % serviceIds.length],
      ],
      verificationStatus: statuses[i % statuses.length],
    });
  }
}

// 4. HOSPITALS (top up to >= 20)
for (let i = 0; i < hospUsers.length; i++) {
  const u = hospUsers[i];
  const exists = await Hospital.findOne({ user: u._id }).lean();
  if (!exists) {
    await Hospital.create({
      user: u._id,
      name: `Swat Care Hospital ${i + 1}`,
      address: `${SWAT_AREAS[i % SWAT_AREAS.length]}, Mingora, Swat`,
      services: [
        serviceIds[i % serviceIds.length],
        serviceIds[(i + 2) % serviceIds.length],
        serviceIds[(i + 4) % serviceIds.length],
      ],
      verificationStatus: statuses[i % statuses.length],
    });
  }
}

// 5. LABORATORIES (top up to >= 20)
for (let i = 0; i < labUsers.length; i++) {
  const u = labUsers[i];
  const exists = await Laboratory.findOne({ user: u._id }).lean();
  if (!exists) {
    await Laboratory.create({
      user: u._id,
      name: `Swat Diagnostic Lab ${i + 1}`,
      address: `${SWAT_AREAS[(i + 3) % SWAT_AREAS.length]}, Mingora, Swat`,
      services: [
        serviceIds[i % serviceIds.length],
        serviceIds[(i + 3) % serviceIds.length],
      ],
      verificationStatus: statuses[i % statuses.length],
    });
  }
}

const profs = await Professional.find({}).lean();
const hosps = await Hospital.find({}).lean();
const labs = await Laboratory.find({}).lean();

// 6. BOOKINGS (top up to >= 20, including completed ones for reviews)
let bookings = await Booking.find({}).lean();
let bIdx = 0;
while (bookings.length < TARGET) {
  const patient = patientUsers[bIdx % patientUsers.length];
  const service = allServices[bIdx % allServices.length];
  const providerType = bIdx % 3;
  const bookingDate = new Date(Date.UTC(2026, 11, 24 + (bIdx % 7), 10, 0, 0));
  const status = bIdx < 22 ? "completed" : "pending";

  const payload = {
    patient: patient._id,
    service: service._id,
    bookingDate,
    address: `${SWAT_AREAS[bIdx % SWAT_AREAS.length]}, Mingora, Swat`,
    status,
  };

  if (providerType === 0 && profs.length) {
    payload.professional = profs[bIdx % profs.length]._id;
  } else if (providerType === 1 && hosps.length) {
    payload.hospital = hosps[bIdx % hosps.length]._id;
  } else if (labs.length) {
    payload.laboratory = labs[bIdx % labs.length]._id;
  }

  await Booking.create(payload);
  bIdx += 1;
  bookings = await Booking.find({}).lean();
}

// 7. REVIEWS (top up to >= 20, tied to completed bookings with a professional)
const reviewableBookings = bookings.filter(
  (b) => b.status === "completed" && b.professional,
);
for (const b of reviewableBookings) {
  const count = await Review.countDocuments({});
  if (count >= TARGET) break;
  const exists = await Review.findOne({ booking: b._id }).lean();
  if (!exists) {
    await Review.create({
      booking: b._id,
      patient: b.patient,
      professional: b.professional,
      rating: 4 + (count % 2),
      comment: "Reliable care and clear guidance in Mingora.",
    });
  }
}

const summary = {
  users: await User.countDocuments({}),
  services: await Service.countDocuments({}),
  professionals: await Professional.countDocuments({}),
  hospitals: await Hospital.countDocuments({}),
  laboratories: await Laboratory.countDocuments({}),
  bookings: await Booking.countDocuments({}),
  reviews: await Review.countDocuments({}),
};

const existingReviews = await Review.countDocuments({});
if (existingReviews < 20) {
  const needed = 20 - existingReviews;
  for (let i = 0; i < needed; i++) {
    const patient = patientUsers[i % patientUsers.length];
    const prof = profs[i % profs.length];
    const service = allServices[i % allServices.length];

    const b = await Booking.create({
      patient: patient._id,
      professional: prof._id,
      service: service._id,
      bookingDate: new Date(Date.UTC(2026, 11, 15 + (i % 7), 11, 0, 0)),
      address: `${SWAT_AREAS[i % SWAT_AREAS.length]}, Mingora, Swat`,
      status: "completed",
    });

    await Review.create({
      booking: b._id,
      patient: patient._id,
      professional: prof._id,
      rating: 4 + (i % 2),
      comment: "Great experience and clear follow-up advice.",
    });
  }
}

console.log("Final counts:", summary);
await mongoose.disconnect();
