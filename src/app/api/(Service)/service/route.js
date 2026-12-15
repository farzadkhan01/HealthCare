import apiHandler from "@/app/libs/apiHandler";
import { pickAllowedFields } from "@/app/libs/validators";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import Service from "@/app/models/Service";

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  const serviceData = pickAllowedFields(body, ["name", "category", "isActive"]);

  const { name, category } = serviceData;

  if (!name || !category) {
    return errorResponse("Name and category are required.", 400);
  }

  const service = await Service.create(serviceData);

  return successResponse({ service }, 201);
});
