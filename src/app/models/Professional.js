import mongoose from "mongoose";

const ProfessionalSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    unique: true,
    required: [true, "Please provide userId"],
  },
  qualification: {
    type: String,
    required: [true, "Please define your Qualification!"],
  },
  experience: {
    type: Number,
    required: [true, "Please refine your experience!"],
  },
  services: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      unique: true,
      required: [true, "Please provide serviceId"],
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
});

const Professional =
  mongoose.models.Professional ||
  mongoose.model("Professional", ProfessionalSchema);
export default Professional;
