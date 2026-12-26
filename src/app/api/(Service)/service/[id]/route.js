import apiHandler from "@/app/libs/apiHandler";
import Service from "@/app/models/Service";
import Hospital from "@/app/models/Hospital";
import Laboratory from "@/app/models/Laboratory";
import Professional from "@/app/models/Professional";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { getCurrentUser } from "@/app/libs/auth";
import { escapeRegex } from "@/app/libs/queryOptions";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const MAX_NAME_LENGTH = 160;
const MAX_CATEGORY_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 1000;
const PUBLIC_SELECT = "name category description isActive createdAt";

// GET SINGLE SERVICE (public, active only)
export const GET = apiHandler(async (req, { params }) => {
  const limited = enforceModelRateLimit(req, "services");
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid service ID.", 400);
  }

  const service = await Service.findOne({ _id: id, isActive: true })
    .select(PUBLIC_SELECT)
    .lean();

  if (!service) {
    return errorResponse("Service not found.", 404);
  }

  return successResponse({ service });
});

// UPDATE SERVICE (admin only)
export const PATCH = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "admin") {
    return errorResponse("You are not authorized.", 403);
  }

  const limited = enforceModelRateLimit(
    req,
    "services",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid service ID.", 400);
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
    "name",
    "category",
    "description",
    "isActive",
  ]);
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
    const trimmedName = rawUpdate.name.trim();
    const duplicate = await Service.exists({
      _id: { $ne: id },
      name: new RegExp(`^${escapeRegex(trimmedName)}$`, "i"),
    });
    if (duplicate) {
      return errorResponse("A service with this name already exists.", 409);
    }
    updateData.name = trimmedName;
  }

  if (rawUpdate.category !== undefined) {
    if (
      typeof rawUpdate.category !== "string" ||
      !rawUpdate.category.trim() ||
      rawUpdate.category.trim().length > MAX_CATEGORY_LENGTH
    ) {
      return errorResponse(
        `Category must be a non-empty string under ${MAX_CATEGORY_LENGTH} characters.`,
        400,
      );
    }
    updateData.category = rawUpdate.category.trim();
  }

  if (rawUpdate.description !== undefined) {
    if (rawUpdate.description === null) {
      updateData.description = "";
    } else if (typeof rawUpdate.description !== "string") {
      return errorResponse("Description must be a string.", 400);
    } else {
      const trimmedDesc = rawUpdate.description.trim();
      if (trimmedDesc.length > MAX_DESCRIPTION_LENGTH) {
        return errorResponse(
          `Description cannot exceed ${MAX_DESCRIPTION_LENGTH} characters.`,
          400,
        );
      }
      updateData.description = trimmedDesc;
    }
  }

  if (rawUpdate.isActive !== undefined) {
    if (typeof rawUpdate.isActive !== "boolean") {
      return errorResponse("isActive must be a boolean.", 400);
    }
    updateData.isActive = rawUpdate.isActive;
  }

  if (Object.keys(updateData).length === 0) {
    return errorResponse("No valid fields provided for update.", 400);
  }

  const service = await Service.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  })
    .select(PUBLIC_SELECT)
    .lean();

  if (!service) {
    return errorResponse("Service not found.", 404);
  }

  return successResponse({ service });
});

// DELETE SERVICE (admin only)
export const DELETE = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "admin") {
    return errorResponse("You are not authorized.", 403);
  }

  const limited = enforceModelRateLimit(
    req,
    "services",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid service ID.", 400);
  }

  const service = await Service.findByIdAndDelete(id).select("_id").lean();

  if (!service) {
    return errorResponse("Service not found.", 404);
  }

  await Promise.all([
    Hospital.updateMany({ services: id }, { $pull: { services: id } }),
    Laboratory.updateMany({ services: id }, { $pull: { services: id } }),
    Professional.updateMany({ services: id }, { $pull: { services: id } }),
  ]);

  return successResponse({
    message: "Service deleted successfully.",
  });
});
