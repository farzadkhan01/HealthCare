import apiHandler from "@/app/libs/apiHandler";
import Laboratory from "@/app/models/Laboratory";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { pickAllowedFields } from "@/app/libs/validators";

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  const laboratoryData = pickAllowedFields(body, ["user", "name", "address"]);

  const { user, name, address } = laboratoryData;

  if (!user || !name || !address) {
    return errorResponse("Please provide all required fields.", 400);
  }

  const laboratory = await Laboratory.create(laboratoryData);

  await laboratory.populate({
    path: "user",
    select: "name email",
  });

  return successResponse({ laboratory }, 201);
});
