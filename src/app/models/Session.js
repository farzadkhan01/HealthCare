import mongoose from "mongoose";

const SessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Session must belong to a user."],
    },
    tokenHash: {
      type: String,
      required: [true, "Session token has is required."],
      unique: true,
      select: false,
    },
    expiresAt: {
      type: Date,
      required: [true, "Session expiration date is required."],
    },
  },
  { timestamps: true },
);

// Automatically delete expired sessions.
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Session =
  mongoose.models.Session || mongoose.model("Session", SessionSchema);

export default Session;
