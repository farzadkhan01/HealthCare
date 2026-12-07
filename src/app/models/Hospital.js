import mongoose from "mongoose";

const HospitalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      required: [true, "Please provide userId"],
    },
    name: {
      type: String,
      required: [true, "Please provide hospital name"],
      trim: true,
    },
    address: {
      type: String,
      require: [true, "Please provide hospital location"],
    },
    verificationStatus: {
      type: String,
      enum: {
        values: ["pending", "approved", "rejected"],
      },
    },
  },
  {
    timestamps: true,
  },
);

const Hospital = mongoose.model("Hospital", HospitalSchema);
export default Hospital;
