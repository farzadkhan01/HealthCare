import apiHandler from "@/app/libs/apiHandler";
import Laboratory from "@/app/models/Laboratory";
import { successResponse } from "@/app/libs/apiResponse";

export const GET = apiHandler(async () => {
  const laboratories = await Laboratory.find({})
    .populate({ path: "user", select: "name email" })
    .lean();

  return successResponse({
    results: laboratories.length,
    laboratories,
  });
});
