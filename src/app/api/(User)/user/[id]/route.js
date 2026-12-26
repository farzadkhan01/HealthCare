import apiHandler from "@/app/libs/apiHandler";
import User from "@/app/models/User";
import Hospital from "@/app/models/Hospital";
import Laboratory from "@/app/models/Laboratory";
import Professional from "@/app/models/Professional";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { getCurrentUser } from "@/app/libs/auth";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const USER_SELECT = "name email phone role createdAt";
const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 254;
const MIN_PHONE_LENGTH = 7;
const MAX_PHONE_LENGTH = 30;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s\-()]+$/;

const isOwnerOrAdmin = (currentUser, targetId) =>
  currentUser._id.toString() === targetId || currentUser.role === "admin";

export const GET = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const limited = enforceModelRateLimit(
    req,
    "users",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid user ID.", 400);
  }

  if (!isOwnerOrAdmin(currentUser, id)) {
    return errorResponse("You are not authorized.", 403);
  }

  const user = await User.findById(id).select(USER_SELECT).lean();

  if (!user) {
    return errorResponse("User not found.", 404);
  }

  return successResponse({ user });
});

export const PATCH = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const limited = enforceModelRateLimit(
    req,
    "users",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid user ID.", 400);
  }

  if (!isOwnerOrAdmin(currentUser, id)) {
    return errorResponse("You are not authorized.", 403);
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid JSON request body.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return errorResponse("Invalid request payload.", 400);
  }

  const rawUpdate = pickAllowedFields(body, ["name", "email", "phone"]);
  const updateData = {};

  if (rawUpdate.name !== undefined) {
    if (
      typeof rawUpdate.name !== "string" ||
      !rawUpdate.name.trim() ||
      rawUpdate.name.trim().length > MAX_NAME_LENGTH
    ) {
      return errorResponse(
        `Name must be a non-empty string under ${MAX_NAME_LENGTH} characters.`,
        400,
      );
    }
    updateData.name = rawUpdate.name.trim();
  }

  if (rawUpdate.email !== undefined) {
    if (typeof rawUpdate.email !== "string") {
      return errorResponse("Email must be a string.", 400);
    }
    const normalizedEmail = rawUpdate.email.trim().toLowerCase();
    if (
      !normalizedEmail ||
      normalizedEmail.length > MAX_EMAIL_LENGTH ||
      !EMAIL_REGEX.test(normalizedEmail)
    ) {
      return errorResponse("Please provide a valid email address.", 400);
    }
    const duplicate = await User.exists({
      _id: { $ne: id },
      email: normalizedEmail,
    });
    if (duplicate) {
      return errorResponse("An account with this email already exists.", 409);
    }
    updateData.email = normalizedEmail;
  }

  if (rawUpdate.phone !== undefined) {
    if (typeof rawUpdate.phone !== "string") {
      return errorResponse("Phone number must be a string.", 400);
    }
    const trimmedPhone = rawUpdate.phone.trim();
    if (
      trimmedPhone.length < MIN_PHONE_LENGTH ||
      trimmedPhone.length > MAX_PHONE_LENGTH ||
      !PHONE_REGEX.test(trimmedPhone)
    ) {
      return errorResponse("Please provide a valid phone number.", 400);
    }
    updateData.phone = trimmedPhone;
  }

  if (Object.keys(updateData).length === 0) {
    return errorResponse("No valid fields provided for update.", 400);
  }

  const user = await User.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  })
    .select(USER_SELECT)
    .lean();

  if (!user) {
    return errorResponse("User not found.", 404);
  }

  return successResponse({ user });
});

export const DELETE = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const limited = enforceModelRateLimit(
    req,
    "users",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid user ID.", 400);
  }

  if (!isOwnerOrAdmin(currentUser, id)) {
    return errorResponse("You are not authorized.", 403);
  }

  const existing = await User.findById(id).select("role").lean();

  if (!existing) {
    return errorResponse("User not found.", 404);
  }

  if (existing.role === "admin") {
    const adminCount = await User.countDocuments({ role: "admin" });
    if (adminCount <= 1) {
      return errorResponse("Cannot delete the last admin account.", 400);
    }
  }

  await User.findByIdAndDelete(id);

  if (existing.role !== "patient") {
    await Promise.all([
      Hospital.deleteOne({ user: id }),
      Laboratory.deleteOne({ user: id }),
      Professional.deleteOne({ user: id }),
    ]);
  }

  return successResponse({
    message: "User deleted successfully.",
  });
});
