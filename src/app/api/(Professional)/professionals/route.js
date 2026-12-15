import apiHandler from "@/app/libs/apiHandler";
import { populateProfessional } from "@/app/libs/professionalQuaries";
import Professional from "@/app/models/Professional";
import { successResponse } from "@/app/libs/apiResponse";

export const GET = apiHandler(async (req) => {
  const professionals = await populateProfessional(
    Professional.find({}),
  ).lean();

  return successResponse({
    result: professionals.length,
    professionals,
  });
});
