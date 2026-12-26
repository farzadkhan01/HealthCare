import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "A user must have name!"],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, "A user must have email!"],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide a valid email."],
    },
    password: {
      type: String,
      required: [true, "A user must have a password!"],
      select: false,
    },
    phone: {
      type: String,
      required: [true, "A user must have a phone number!"],
      trim: true,
      maxlength: 30,
    },
    role: {
      type: String,
      enum: {
        values: ["patient", "hospital", "professional", "laboratory", "admin"],
        message:
          "Role must be patient, hospital, professional, laboratory, or admin.",
      },
      required: [true, "Please provide a user role."],
    },
  },
  {
    timestamps: true,
  },
);

UserSchema.index({ role: 1, createdAt: -1 });

const User = mongoose.models.User || mongoose.model("User", UserSchema);
export default User;
