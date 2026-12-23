import mongoose from "mongoose";
import User from "../src/app/models/User.js";
import Service from "../src/app/models/Service.js";
import Professional from "../src/app/models/Professional.js";
import Hospital from "../src/app/models/Hospital.js";
import Laboratory from "../src/app/models/Laboratory.js";

const { MONGODB_URL } = process.env;
if (!MONGODB_URL) throw new Error("Missing MONGODB_URL");

await mongoose.connect(MONGODB_URL);

const services = await Service.find({ isActive: true }).lean();
const byName = Object.fromEntries(services.map((s) => [s.name, s._id]));

async function getUserId(email) {
  const user = await User.findOne({ email }).select("_id").lean();
  if (!user)
    throw new Error(`Missing user for ${email}. Run seedUsers.mjs first.`);
  return user._id;
}

const profs = [
  {
    user: await getUserId("kamran.doc@swatcare.pk"),
    specialization: "Internal Medicine & Cardiology",
    services: [
      byName["General Physician Consultation"],
      byName["Cardiology Consultation"],
    ].filter(Boolean),
    verificationStatus: "approved",
  },
  {
    user: await getUserId("sana.doc@swatcare.pk"),
    specialization: "Gynecology & Pediatrics",
    services: [
      byName["Gynecology & Obstetrics"],
      byName["Pediatrics & Child Care"],
    ].filter(Boolean),
    verificationStatus: "approved",
  },
  {
    user: await getUserId("tariq.pt@swatcare.pk"),
    specialization: "Physiotherapy",
    services: [byName["Physiotherapy & Rehabilitation"]].filter(Boolean),
    verificationStatus: "pending",
  },
];

for (const p of profs) {
  await Professional.findOneAndUpdate(
    { user: p.user },
    { $set: p },
    { upsert: true, runValidators: true },
  );
}

const hospitals = [
  {
    user: await getUserId("swatvalley.hosp@swatcare.pk"),
    name: "Swat Valley Medical Complex",
    address: "GT Road, Mingora, Swat",
    services: [
      byName["General Physician Consultation"],
      byName["Cardiology Consultation"],
      byName["Digital X-Ray"],
      byName["Ultrasound Abdomen & Pelvis"],
    ].filter(Boolean),
    verificationStatus: "approved",
  },
  {
    user: await getUserId("mingoracare.hosp@swatcare.pk"),
    name: "Mingora General & Maternity Hospital",
    address: "Rahimabad Chowk, Mingora, Swat",
    services: [
      byName["Gynecology & Obstetrics"],
      byName["Pediatrics & Child Care"],
    ].filter(Boolean),
    verificationStatus: "pending",
  },
];

for (const h of hospitals) {
  await Hospital.findOneAndUpdate(
    { user: h.user },
    { $set: h },
    { upsert: true, runValidators: true },
  );
}

const labs = [
  {
    user: await getUserId("alshifa.lab@swatcare.pk"),
    name: "Al-Shifa Diagnostic Center",
    address: "Main Bazar, Mingora, Swat",
    services: [
      byName["Complete Blood Count (CBC)"],
      byName["HbA1c & Fasting Blood Sugar"],
      byName["Lipid Profile"],
    ].filter(Boolean),
    verificationStatus: "approved",
  },
  {
    user: await getUserId("saidulab.lab@swatcare.pk"),
    name: "Saidu Reference Pathology Lab",
    address: "Saidu Sharif Road, Mingora, Swat",
    services: [
      byName["Complete Blood Count (CBC)"],
      byName["Liver & Kidney Function Tests (LFT/RFT)"],
    ].filter(Boolean),
    verificationStatus: "pending",
  },
];

for (const l of labs) {
  await Laboratory.findOneAndUpdate(
    { user: l.user },
    { $set: l },
    { upsert: true, runValidators: true },
  );
}

console.log("Seeded professionals, hospitals, and laboratories.");
await mongoose.disconnect();
