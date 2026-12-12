import mongoose from "mongoose";

const BookingSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Patient must be defined."],
    },
    professional: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Professional",
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
    },
    laboratory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Laboratory",
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: [true],
    },
    bookingDate: {
      type: Date,
      required: [true, "Booking Date must be defined!"],
    },
    address: {
      type: String,
      required: [true, "Please define address"],
    },
    status: {
      type: String,
      enum: {
        values: ["pending", "accepted", "rejected", "completed", "cancelled"],
        message: "Please provide correct status",
      },
      default: "pending",
    },
  },
  { timestamps: true },
);

const Booking =
  mongoose.models.Booking || mongoose.model("Booking", BookingSchema);
export default Booking;
