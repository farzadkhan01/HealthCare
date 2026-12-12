import mongoose from "mongoose";

const ProfessionalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      required: [true, "Please provide userId"],
    },
    qualification: {
      type: String,
      required: [true, "Please define your Qualification!"],
      trim: true,
    },
    experience: {
      type: Number,
      required: [true, "Please refine your experience!"],
      min: 0,
    },
    services: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Service",
      },
    ],
    verificationStatus: {
      type: String,
      enum: {
        values: ["pending", "approved", "rejected"],
        message: "Please provide correct verification status",
      },
      default: "pending",
    },
  },
  { timestamps: true },
);

const Professional =
  mongoose.models.Professional ||
  mongoose.model("Professional", ProfessionalSchema);
export default Professional;
