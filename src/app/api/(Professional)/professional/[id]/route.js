import apiHandler from "@/app/libs/apiHandler";
import Professional from "@/app/models/Professional";
import Service from "@/app/models/Service";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { populateProfessional } from "@/app/libs/professionalQuaries";
import { getCurrentUser } from "@/app/libs/auth";

// GET SINGLE PROFESSIONAL (public, approved only)
export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid professional ID.", 400);
  }

  const professional = await populateProfessional(
    Professional.findOne({ _id: id, verificationStatus: "approved" }),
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

  const body = await req.json();
  const updateData = pickAllowedFields(body, [
    "qualification",
    "experience",
    "services",
  ]);

  if (Object.keys(updateData).length === 0) {
    return errorResponse("No valid fields provided for update.", 400);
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

  const professional = await populateProfessional(
    Professional.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }),
  );

  return successResponse({ professional });
});

// DELETE PROFESSIONAL (owner or admin)
export const DELETE = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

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
