import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/User";
import Hospital from "@/app/models/Hospital";
import Service from "@/app/models/Service";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { getCurrentUser } from "@/app/libs/auth";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const MAX_NAME_LENGTH = 160;
const MAX_ADDRESS_LENGTH = 300;
const PUBLIC_SELECT = "name address services verificationStatus createdAt";
const OWNER_SELECT = "user name address services verificationStatus createdAt";

// GET SINGLE HOSPITAL (public, approved only)
export const GET = apiHandler(async (req, { params }) => {
  const limited = enforceModelRateLimit(req, "hospitals");
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid hospital ID.", 400);
  }

  const hospital = await Hospital.findOne({
    _id: id,
    verificationStatus: "approved",
  })
    .select(PUBLIC_SELECT)
    .populate({
      path: "services",
      select: "name category",
      match: { isActive: true },
    })
    .lean();

  if (!hospital) {
    return errorResponse("Hospital not found.", 404);
  }

  return successResponse({ hospital });
});

// UPDATE HOSPITAL (owner or admin)
export const PATCH = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const limited = enforceModelRateLimit(
    req,
    "hospitals",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid hospital ID.", 400);
  }

  const existing = await Hospital.findById(id).select("user").lean();

  if (!existing) {
    return errorResponse("Hospital not found.", 404);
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

  const rawUpdate = pickAllowedFields(body, ["name", "address", "services"]);
  const updateData = {};

  if (rawUpdate.name !== undefined) {
    if (
      typeof rawUpdate.name !== "string" ||
      !rawUpdate.name.trim() ||
      rawUpdate.name.trim().length > MAX_NAME_LENGTH
    ) {
      return errorResponse(
        `Hospital name must be a non-empty string under ${MAX_NAME_LENGTH} characters.`,
        400,
      );
    }
    updateData.name = rawUpdate.name.trim();
  }

  if (rawUpdate.address !== undefined) {
    if (
      typeof rawUpdate.address !== "string" ||
      !rawUpdate.address.trim() ||
      rawUpdate.address.trim().length > MAX_ADDRESS_LENGTH
    ) {
      return errorResponse(
        `Address must be a non-empty string under ${MAX_ADDRESS_LENGTH} characters.`,
        400,
      );
    }
    updateData.address = rawUpdate.address.trim();
  }

  if (rawUpdate.services !== undefined) {
    if (!Array.isArray(rawUpdate.services)) {
      return errorResponse("Services must be an array of IDs.", 400);
    }
    if (
      rawUpdate.services.some(
        (serviceId) =>
          typeof serviceId !== "string" || !isValidObjectId(serviceId),
      )
    ) {
      return errorResponse("One or more service IDs are invalid.", 400);
    }
    const uniqueIds = Array.from(new Set(rawUpdate.services));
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

  if (Object.keys(updateData).length === 0) {
    return errorResponse("No valid fields provided for update.", 400);
  }

  const hospital = await Hospital.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  })
    .select(OWNER_SELECT)
    .populate([
      { path: "user", select: "name -_id" },
      { path: "services", select: "name category" },
    ])
    .lean();

  return successResponse({ hospital });
});

// DELETE HOSPITAL (owner or admin)
export const DELETE = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const limited = enforceModelRateLimit(
    req,
    "hospitals",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid hospital ID.", 400);
  }

  const existing = await Hospital.findById(id).select("user").lean();

  if (!existing) {
    return errorResponse("Hospital not found.", 404);
  }

  const isOwner = existing.user.toString() === currentUser._id.toString();
  const isAdmin = currentUser.role === "admin";

  if (!isOwner && !isAdmin) {
    return errorResponse("You are not authorized.", 403);
  }

  await Hospital.findByIdAndDelete(id);

  return successResponse({
    message: "Hospital deleted successfully.",
  });
});
