import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/User";
import Professional from "@/app/models/Professional";
import Service from "@/app/models/Service";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { populateProfessional } from "@/app/libs/professionalQuaries";
import { getCurrentUser } from "@/app/libs/auth";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const MAX_TEXT_LENGTH = 160;
const MAX_EXPERIENCE_YEARS = 80;
const PUBLIC_SELECT =
  "user specialization qualification experience services verificationStatus createdAt";

// GET SINGLE PROFESSIONAL (public, approved only)
export const GET = apiHandler(async (req, { params }) => {
  const limited = enforceModelRateLimit(req, "professionals");
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid professional ID.", 400);
  }

  const professional = await populateProfessional(
    Professional.findOne({ _id: id, verificationStatus: "approved" }).select(
      PUBLIC_SELECT,
    ),
  ).lean();

  if (!professional) {
    return errorResponse("Professional not found.", 404);
  }

  return successResponse({ professional });
});

// UPDATE PROFESSIONAL (owner or admin)
export const PATCH = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const limited = enforceModelRateLimit(
    req,
    "professionals",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid professional ID.", 400);
  }

  const existing = await Professional.findById(id);

  if (!existing) {
    return errorResponse("Professional not found.", 404);
  }

  const isOwner = existing.user.toString() === currentUser._id.toString();
  const isAdmin = currentUser.role === "admin";

  if (!isOwner && !isAdmin) {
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

  const rawUpdate = pickAllowedFields(body, [
    "specialization",
    "qualification",
    "experience",
    "services",
  ]);

  if (Object.keys(rawUpdate).length === 0) {
    return errorResponse("No valid fields provided for update.", 400);
  }

  const updateData = {};

  if (rawUpdate.specialization !== undefined) {
    if (
      typeof rawUpdate.specialization !== "string" ||
      !rawUpdate.specialization.trim() ||
      rawUpdate.specialization.trim().length > MAX_TEXT_LENGTH
    ) {
      return errorResponse(
        `Specialization must be a non-empty string under ${MAX_TEXT_LENGTH} characters.`,
        400,
      );
    }
    updateData.specialization = rawUpdate.specialization.trim();
  }

  if (rawUpdate.qualification !== undefined) {
    if (
      typeof rawUpdate.qualification !== "string" ||
      !rawUpdate.qualification.trim() ||
      rawUpdate.qualification.trim().length > MAX_TEXT_LENGTH
    ) {
      return errorResponse(
        `Qualification must be a non-empty string under ${MAX_TEXT_LENGTH} characters.`,
        400,
      );
    }
    updateData.qualification = rawUpdate.qualification.trim();
  }

  if (rawUpdate.experience !== undefined) {
    const expNum = Number(rawUpdate.experience);
    if (
      rawUpdate.experience === "" ||
      rawUpdate.experience === null ||
      !Number.isFinite(expNum) ||
      expNum < 0 ||
      expNum > MAX_EXPERIENCE_YEARS
    ) {
      return errorResponse(
        `Experience must be a number between 0 and ${MAX_EXPERIENCE_YEARS} years.`,
        400,
      );
    }
    updateData.experience = expNum;
  }

  if (rawUpdate.services !== undefined) {
    if (!Array.isArray(rawUpdate.services)) {
      return errorResponse("Services must be an array of IDs.", 400);
    }
    if (rawUpdate.services.some((serviceId) => !isValidObjectId(serviceId))) {
      return errorResponse("One or more service IDs are invalid.", 400);
    }
    const uniqueIds = Array.from(new Set(rawUpdate.services.map(String)));
    const activeServices = await Service.find({
      _id: { $in: uniqueIds },
      isActive: true,
    })
      .select("_id")
      .lean();
    if (activeServices.length !== uniqueIds.length) {
      return errorResponse(
        "One or more selected services do not exist or are inactive.",
        400,
      );
    }
    updateData.services = uniqueIds;
  }

  const professional = await populateProfessional(
    Professional.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).select(PUBLIC_SELECT),
  ).lean();

  return successResponse({ professional });
});

// DELETE PROFESSIONAL (owner or admin)
export const DELETE = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const limited = enforceModelRateLimit(
    req,
    "professionals",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid professional ID.", 400);
  }

  const existing = await Professional.findById(id).lean();

  if (!existing) {
    return errorResponse("Professional not found.", 404);
  }

  const isOwner = existing.user.toString() === currentUser._id.toString();
  const isAdmin = currentUser.role === "admin";

  if (!isOwner && !isAdmin) {
    return errorResponse("You are not authorized.", 403);
  }

  await Professional.findByIdAndDelete(id);

  return successResponse({
    message: "Professional deleted successfully.",
  });
});
