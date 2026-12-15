import apiHandler from "@/app/libs/apiHandler";
import Laboratory from "@/app/models/Laboratory";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";

// GET single laboratory
export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid laboratory ID.", 400);
  }

  const laboratory = await Laboratory.findById(id)
    .populate({ path: "user", select: "name email" })
    .lean();

  if (!laboratory) {
    return errorResponse("Laboratory not found.", 404);
  }

  return successResponse({ laboratory });
});

// UPDATE laboratory
export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid laboratory ID.", 400);
  }

  const body = await req.json();

  const updateData = pickAllowedFields(body, ["name", "address"]);

  if (Object.keys(updateData).length === 0) {
    return errorResponse("Please provide valid fields to update.", 400);
  }

  const laboratory = await Laboratory.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  }).populate({
    path: "user",
    select: "name email",
  });

  if (!laboratory) {
    return errorResponse("Laboratory not found.", 404);
  }

  return successResponse({ laboratory });
});

// DELETE laboratory
export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid laboratory ID.", 400);
  }

  const laboratory = await Laboratory.findByIdAndDelete(id);

  if (!laboratory) {
    return errorResponse("Laboratory not found.", 404);
  }

  return successResponse({
    message: "Laboratory deleted successfully.",
  });
});
