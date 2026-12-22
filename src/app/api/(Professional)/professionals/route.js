import apiHandler from "@/app/libs/apiHandler";
import { populateProfessional } from "@/app/libs/professionalQuaries";
import Professional from "@/app/models/Professional";
import { successResponse } from "@/app/libs/apiResponse";

export const GET = apiHandler(async () => {
  const professionals = await populateProfessional(
    Professional.find({ verificationStatus: "approved" }),
  ).lean();

  return successResponse({
    result: professionals.length,
    professionals,
  });
});
