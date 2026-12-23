import mongoose from "mongoose";

const LaboratorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      required: [true, "Please provide userId"],
    },
    name: {
      type: String,
      required: [true, "Please provide Laboratory name"],
      trim: true,
    },
    address: {
      type: String,
      required: [true, "Please provide laboratory address"],
      trim: true,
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
  {
    timestamps: true,
  },
);

const Laboratory =
  mongoose.models.Laboratory || mongoose.model("Laboratory", LaboratorySchema);
export default Laboratory;
