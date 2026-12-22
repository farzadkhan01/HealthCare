import apiHandler from "@/app/libs/apiHandler";
import Service from "@/app/models/Service";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { getCurrentUser } from "@/app/libs/auth";

// GET SINGLE SERVICE (public, active only)
export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid service ID.", 400);
  }

  const service = await Service.findOne({ _id: id, isActive: true }).lean();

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

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid service ID.", 400);
  }

  const body = await req.json();
  const updateData = pickAllowedFields(body, ["name", "category", "isActive"]);

  if (Object.keys(updateData).length === 0) {
    return errorResponse("No valid fields provided for update.", 400);
  }

  const service = await Service.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });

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

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid service ID.", 400);
  }

  const service = await Service.findByIdAndDelete(id);

  if (!service) {
    return errorResponse("Service not found.", 404);
  }

  return successResponse({
    message: "Service deleted successfully.",
  });
});
