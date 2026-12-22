import apiHandler from "@/app/libs/apiHandler";
import { pickAllowedFields } from "@/app/libs/validators";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { getCurrentUser } from "@/app/libs/auth";
import Service from "@/app/models/Service";

export const POST = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "admin") {
    return errorResponse("You are not authorized.", 403);
  }

  const body = await req.json();

  const serviceData = pickAllowedFields(body, ["name", "category", "isActive"]);
  const { name, category } = serviceData;

  if (!name || !category) {
    return errorResponse("Name and category are required.", 400);
  }

  const service = await Service.create(serviceData);

  return successResponse({ service }, 201);
});
