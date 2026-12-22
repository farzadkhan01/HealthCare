import apiHandler from "@/app/libs/apiHandler";
import Professional from "@/app/models/Professional";
import Service from "@/app/models/Service";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { getCurrentUser } from "@/app/libs/auth";

export const POST = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "professional" && currentUser.role !== "admin") {
    return errorResponse("Only professionals can create a profile.", 403);
  }

  const body = await req.json();

  const professionalData = pickAllowedFields(body, [
    "qualification",
    "experience",
    "services",
  ]);

  const { qualification, experience, services } = professionalData;

  if (!qualification || experience === undefined) {
    return errorResponse("Qualification and experience are required.", 400);
  }

  const existingProfile = await Professional.exists({ user: currentUser._id });
  if (existingProfile) {
    return errorResponse(
      "A professional profile already exists for this account.",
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

  const professional = await Professional.create({
    user: currentUser._id,
    qualification,
    experience,
    services: validatedServices,
    verificationStatus: "pending",
  });

  await professional.populate([
    { path: "user", select: "name" },
    { path: "services", select: "name category" },
  ]);

  return successResponse({ professional }, 201);
});
