import apiHandler from "@/app/libs/apiHandler";
import Hospital from "@/app/models/Hospital";
import { successResponse } from "@/app/libs/apiResponse";

export const GET = apiHandler(async () => {
  const hospitals = await Hospital.find({})
    .populate({ path: "user", select: "name email" })
    .lean();

  return successResponse({
    results: hospitals.length,
    hospitals,
  });
});
