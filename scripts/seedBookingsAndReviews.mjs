import mongoose from "mongoose";
import User from "../src/app/models/User.js";
import Service from "../src/app/models/Service.js";
import Professional from "../src/app/models/Professional.js";
import Hospital from "../src/app/models/Hospital.js";
import Laboratory from "../src/app/models/Laboratory.js";
import Booking from "../src/app/models/Booking.js";
import Review from "../src/app/models/Review.js";

const { MONGODB_URL } = process.env;
if (!MONGODB_URL) throw new Error("Missing MONGODB_URL");

await mongoose.connect(MONGODB_URL);

const bilal = await User.findOne({ email: "bilal.patient@swatcare.pk" }).lean();
const ayesha = await User.findOne({
  email: "ayesha.patient@swatcare.pk",
}).lean();

const cardioService = await Service.findOne({
  name: "Cardiology Consultation",
}).lean();
const cbcService = await Service.findOne({
  name: "Complete Blood Count (CBC)",
}).lean();
const xrayService = await Service.findOne({ name: "Digital X-Ray" }).lean();

const kamranUser = await User.findOne({
  email: "kamran.doc@swatcare.pk",
}).lean();
const kamranProf = await Professional.findOne({ user: kamranUser._id }).lean();

const swatHospUser = await User.findOne({
  email: "swatvalley.hosp@swatcare.pk",
}).lean();
const swatHosp = await Hospital.findOne({ user: swatHospUser._id }).lean();

const alshifaUser = await User.findOne({
  email: "alshifa.lab@swatcare.pk",
}).lean();
const alshifaLab = await Laboratory.findOne({ user: alshifaUser._id }).lean();

// Completed professional booking + review
let completedBooking = await Booking.findOne({
  patient: bilal._id,
  professional: kamranProf._id,
  service: cardioService._id,
});

if (!completedBooking) {
  completedBooking = await Booking.create({
    patient: bilal._id,
    professional: kamranProf._id,
    service: cardioService._id,
    bookingDate: new Date("2026-12-10T10:30:00Z"),
    address: "Naway Kalay, Mingora, Swat",
    status: "completed",
  });
}

await Review.findOneAndUpdate(
  { booking: completedBooking._id },
  {
    $set: {
      booking: completedBooking._id,
      patient: bilal._id,
      professional: kamranProf._id,
      rating: 5,
      comment: "Clear diagnosis and unhurried consultation.",
    },
  },
  { upsert: true, runValidators: true },
);

// Pending hospital & lab bookings
const pendingBookings = [
  {
    patient: ayesha._id,
    hospital: swatHosp._id,
    service: xrayService._id,
    bookingDate: new Date("2026-12-26T09:00:00Z"),
    address: "GT Road, Mingora, Swat",
    status: "pending",
  },
  {
    patient: bilal._id,
    laboratory: alshifaLab._id,
    service: cbcService._id,
    bookingDate: new Date("2026-12-27T08:00:00Z"),
    address: "Main Bazar, Mingora, Swat",
    status: "pending",
  },
];

for (const b of pendingBookings) {
  const exists = await Booking.findOne({
    patient: b.patient,
    service: b.service,
    bookingDate: b.bookingDate,
  });
  if (!exists) await Booking.create(b);
}

console.log("Seeded sample bookings and reviews.");
await mongoose.disconnect();
