import apiHandler from "@/app/libs/apiHandler";
import Professional from "@/app/models/Professional";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { populateProfessional } from "@/app/libs/professionalQuaries";

// GET SINGLE PROFESSIONAL
export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid professional ID.", 400);
  }

  const professional = await populateProfessional(
    Professional.findById(id),
  ).lean();

  if (!professional) {
    return errorResponse("Professional not found.", 404);
  }

  return successResponse({ professional });
});

// UPDATE PROFESSIONAL
export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid professional ID.", 400);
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

  const professional = await populateProfessional(
    Professional.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }),
  );

  if (!professional) {
    return errorResponse("Professional not found.", 404);
  }

  return successResponse({ professional });
});

// DELETE PROFESSIONAL
export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid professional ID.", 400);
  }

  const professional = await Professional.findByIdAndDelete(id);

  if (!professional) {
    return errorResponse("Professional not found.", 404);
  }

  return successResponse({
    message: "Professional deleted successfully.",
  });
});
