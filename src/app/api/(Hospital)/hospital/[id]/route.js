import apiHandler from "@/app/libs/apiHandler";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import Hospital from "@/app/models/Hospital";

// GET SINGLE HOSPITAL
export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid hospital ID.", 400);
  }

  const hospital = await Hospital.findById(id)
    .populate({ path: "user", select: "name email" })
    .lean();

  if (!hospital) {
    return errorResponse("Hospital not found.", 404);
  }

  return successResponse({ hospital });
});

// UPDATE HOSPITAL
export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid hospital ID.", 400);
  }

  const body = await req.json();

  const updateData = pickAllowedFields(body, ["name", "address"]);

  if (Object.keys(updateData).length === 0) {
    return errorResponse("No valid fields provided for update.", 400);
  }

  const hospital = await Hospital.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  }).populate({
    path: "user",
    select: "name email",
  });

  if (!hospital) {
    return errorResponse("Hospital not found.", 404);
  }

  return successResponse({ hospital });
});

// DELETE HOSPITAL
export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid hospital ID.", 400);
  }

  const hospital = await Hospital.findByIdAndDelete(id);

  if (!hospital) {
    return errorResponse("Hospital not found.", 404);
  }

  return successResponse({
    message: "Hospital deleted successfully.",
  });
});
