import apiHandler from "@/app/libs/apiHandler";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { pickAllowedFields } from "@/app/libs/validators";
import Hospital from "@/app/models/Hospital";

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  const hospitalData = pickAllowedFields(body, ["user", "name", "address"]);

  const { user, name, address } = hospitalData;

  if (!user || !name || !address) {
    return errorResponse("Please provide all required fields.", 400);
  }

  const hospital = await Hospital.create(hospitalData);

  await hospital.populate({
    path: "user",
    select: "name email",
  });

  return successResponse({ hospital }, 201);
});
