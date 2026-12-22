import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "A user must have name!"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "A user must have email!"],
      unique: true,
      lowercase: true,
      trim: true,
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

const User = mongoose.models.User || mongoose.model("User", UserSchema);
export default User;
