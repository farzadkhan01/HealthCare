import mongoose from "mongoose";
import Service from "../src/app/models/Service.js";

const { MONGODB_URL } = process.env;

if (!MONGODB_URL) {
  throw new Error("Missing MONGODB_URL");
}

const SERVICES = [
  // Consultations (Professionals & Hospitals)
  {
    name: "General Physician Consultation",
    category: "consultation",
    description: "Routine outpatient medical checkup and diagnosis.",
    isActive: true,
  },
  {
    name: "Cardiology Consultation",
    category: "consultation",
    description: "Heart health evaluation, blood pressure, and ECG review.",
    isActive: true,
  },
  {
    name: "Pediatrics & Child Care",
    category: "consultation",
    description:
      "Infant, child, and adolescent consultations and growth checks.",
    isActive: true,
  },
  {
    name: "Gynecology & Obstetrics",
    category: "consultation",
    description: "Antenatal care, women's health, and maternity consultations.",
    isActive: true,
  },
  {
    name: "Orthopedics Consultation",
    category: "consultation",
    description: "Bone, joint, fracture, and musculoskeletal evaluation.",
    isActive: true,
  },
  {
    name: "Dermatology Consultation",
    category: "consultation",
    description: "Skin, hair, and nail diagnostics and treatment plans.",
    isActive: true,
  },

  // Diagnostic & Lab Tests (Laboratories & Hospitals)
  {
    name: "Complete Blood Count (CBC)",
    category: "laboratory",
    description: "Standard blood panel for infection, anemia, and immunity.",
    isActive: true,
  },
  {
    name: "HbA1c & Fasting Blood Sugar",
    category: "laboratory",
    description: "Diabetes screening and 3-month glycemic control test.",
    isActive: true,
  },
  {
    name: "Lipid Profile",
    category: "laboratory",
    description: "Cholesterol and triglyceride cardiovascular screening.",
    isActive: true,
  },
  {
    name: "Liver & Kidney Function Tests (LFT/RFT)",
    category: "laboratory",
    description: "Hepatic and renal metabolic panels.",
    isActive: true,
  },
  {
    name: "Thyroid Panel (TSH, T3, T4)",
    category: "laboratory",
    description: "Thyroid hormone screening.",
    isActive: true,
  },

  // Imaging & Procedures (Hospitals & Diagnostic Centers)
  {
    name: "Digital X-Ray",
    category: "imaging",
    description: "Chest, limb, and spine radiographic imaging.",
    isActive: true,
  },
  {
    name: "Ultrasound Abdomen & Pelvis",
    category: "imaging",
    description: "Non-invasive diagnostic sonography.",
    isActive: true,
  },
  {
    name: "ECG (Electrocardiogram)",
    category: "imaging",
    description: "Resting cardiac electrical tracing.",
    isActive: true,
  },

  // Home / Ongoing Care (Professionals)
  {
    name: "Physiotherapy & Rehabilitation",
    category: "therapy",
    description: "Mobility recovery, post-op rehab, and pain management.",
    isActive: true,
  },
  {
    name: "Home Nursing & Wound Care",
    category: "home-care",
    description: "Dressings, vitals monitoring, and scheduled home visits.",
    isActive: true,
  },
];

await mongoose.connect(MONGODB_URL);

let created = 0;
let updated = 0;

for (const item of SERVICES) {
  const existing = await Service.findOne({ name: item.name });
  if (existing) {
    existing.category = item.category ?? existing.category;
    existing.description = item.description ?? existing.description;
    existing.isActive = item.isActive;
    await existing.save();
    updated += 1;
  } else {
    await Service.create(item);
    created += 1;
  }
}

console.log(`Seed complete: ${created} created, ${updated} updated.`);
await mongoose.disconnect();

// node --env-file=.env.local scripts/seedServices.mjs
