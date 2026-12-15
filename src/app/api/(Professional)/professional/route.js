import apiHandler from "@/app/libs/apiHandler";
import Professional from "@/app/models/Professional";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { pickAllowedFields } from "@/app/libs/validators";

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  const professionalData = pickAllowedFields(body, [
    "user",
    "qualification",
    "experience",
    "services",
  ]);

  if (!professionalData.user) {
    return errorResponse("User ID is required.", 400);
  }

  const professional = await Professional.create(professionalData);

  await professional.populate([
    { path: "user", select: "name email" },
    { path: "services", select: "name category" },
  ]);

  return successResponse({ professional }, 201);
});
