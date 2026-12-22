import apiHandler from "@/app/libs/apiHandler";
import { successResponse } from "@/app/libs/apiResponse";
import Service from "@/app/models/Service";

export const GET = apiHandler(async () => {
  const services = await Service.find({ isActive: true }).lean();

  return successResponse({
    results: services.length,
    services,
  });
});
