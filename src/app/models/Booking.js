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
      required: [true, "Service must be defined."],
    },

    bookingDate: {
      type: Date,
      required: [true, "Booking date must be defined!"],
    },

    address: {
      type: String,
      required: [true, "Please define address."],
      trim: true,
    },

    status: {
      type: String,
      enum: {
        values: ["pending", "accepted", "rejected", "completed", "cancelled"],
        message: "Please provide correct status.",
      },
      default: "pending",
    },
  },
  { timestamps: true },
);

// Exactly one provider must be selected.
BookingSchema.pre("validate", function () {
  const providers = [this.professional, this.hospital, this.laboratory];

  const selectedProviders = providers.filter(Boolean).length;

  if (selectedProviders !== 1) {
    this.invalidate(
      "professional",
      "A booking must have exactly one provider: professional, hospital, or laboratory.",
    );
  }
});

const Booking =
  mongoose.models.Booking || mongoose.model("Booking", BookingSchema);

export default Booking;
