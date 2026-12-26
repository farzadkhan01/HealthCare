import mongoose from "mongoose";

const ServiceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Service must have a name."],
      trim: true,
      unique: true,
      maxlength: 160,
    },
    category: {
      type: String,
      required: [true, "Please define category."],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

ServiceSchema.index({ isActive: 1, name: 1 });

const Service =
  mongoose.models.Service || mongoose.model("Service", ServiceSchema);

export default Service;
