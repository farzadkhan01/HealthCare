import apiHandler from "@/app/libs/apiHandler";
import Laboratory from "@/app/models/Laboratory";
import Service from "@/app/models/Service";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { getCurrentUser } from "@/app/libs/auth";

// GET single laboratory (public, approved only)
export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid laboratory ID.", 400);
  }

  const laboratory = await Laboratory.findOne({
    _id: id,
    verificationStatus: "approved",
  })
    .populate({ path: "user", select: "name" })
    .lean();

  if (!laboratory) {
    return errorResponse("Laboratory not found.", 404);
  }

  return successResponse({ laboratory });
});

// UPDATE laboratory (owner or admin)
export const PATCH = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid laboratory ID.", 400);
  }

  const existing = await Laboratory.findById(id);

  if (!existing) {
    return errorResponse("Laboratory not found.", 404);
  }

  const isOwner = existing.user.toString() === currentUser._id.toString();
  const isAdmin = currentUser.role === "admin";

  if (!isOwner && !isAdmin) {
    return errorResponse("You are not authorized.", 403);
  }

  const body = await req.json();
  const updateData = pickAllowedFields(body, ["name", "address", "services"]);

  if (Object.keys(updateData).length === 0) {
    return errorResponse("Please provide valid fields to update.", 400);
  }

  if (updateData.services !== undefined) {
    if (!Array.isArray(updateData.services)) {
      return errorResponse("Services must be an array of IDs.", 400);
    }
    if (updateData.services.some((serviceId) => !isValidObjectId(serviceId))) {
      return errorResponse("One or more service IDs are invalid.", 400);
    }
    const activeServices = await Service.find({
      _id: { $in: updateData.services },
      isActive: true,
    })
      .select("_id")
      .lean();
    if (
      activeServices.length !== new Set(updateData.services.map(String)).size
    ) {
      return errorResponse(
        "One or more selected services do not exist or are inactive.",
        400,
      );
    }
  }

  const laboratory = await Laboratory.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  }).populate({
    path: "user",
    select: "name",
  });

  return successResponse({ laboratory });
});

// DELETE laboratory (owner or admin)
export const DELETE = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid laboratory ID.", 400);
  }

  const existing = await Laboratory.findById(id).lean();

  if (!existing) {
    return errorResponse("Laboratory not found.", 404);
  }

  const isOwner = existing.user.toString() === currentUser._id.toString();
  const isAdmin = currentUser.role === "admin";

  if (!isOwner && !isAdmin) {
    return errorResponse("You are not authorized.", 403);
  }

  await Laboratory.findByIdAndDelete(id);

  return successResponse({
    message: "Laboratory deleted successfully.",
  });
});
