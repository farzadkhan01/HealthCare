import apiHandler from "@/app/libs/apiHandler";
import Laboratory from "@/app/models/Laboratory";
import Service from "@/app/models/Service";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { getCurrentUser } from "@/app/libs/auth";

export const POST = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "laboratory" && currentUser.role !== "admin") {
    return errorResponse("Only laboratories can create a profile.", 403);
  }

  const body = await req.json();

  const laboratoryData = pickAllowedFields(body, [
    "name",
    "address",
    "services",
  ]);

  const { name, address, services } = laboratoryData;

  if (!name || !address) {
    return errorResponse("Please provide all required fields.", 400);
  }

  const existingProfile = await Laboratory.exists({ user: currentUser._id });
  if (existingProfile) {
    return errorResponse(
      "A laboratory profile already exists for this account.",
      409,
    );
  }

  let validatedServices = [];
  if (services !== undefined) {
    if (!Array.isArray(services)) {
      return errorResponse("Services must be an array of IDs.", 400);
    }
    if (services.some((id) => !isValidObjectId(id))) {
      return errorResponse("One or more service IDs are invalid.", 400);
    }
    const activeServices = await Service.find({
      _id: { $in: services },
      isActive: true,
    })
      .select("_id")
      .lean();
    if (activeServices.length !== new Set(services.map(String)).size) {
      return errorResponse(
        "One or more selected services do not exist or are inactive.",
        400,
      );
    }
    validatedServices = services;
  }

  const laboratory = await Laboratory.create({
    user: currentUser._id,
    name,
    address,
    services: validatedServices,
    verificationStatus: "pending",
  });

  await laboratory.populate({
    path: "user",
    select: "name",
  });

  return successResponse({ laboratory }, 201);
});
