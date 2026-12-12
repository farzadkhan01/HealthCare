import mongoose from "mongoose";

const ReviewSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Please define patient name."],
    },
    professional: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Professional",
      required: [true, "Please provide professional's id."],
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: [true, "Please provide Booking id."],
      unique: true,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      required: [true, "Please give rating."],
    },
    comment: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true },
);

const Review = mongoose.models.Review || mongoose.model("Review", ReviewSchema);

export default Review;
