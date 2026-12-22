import apiHandler from "@/app/libs/apiHandler";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { getCurrentUser } from "@/app/libs/auth";
import Hospital from "@/app/models/Hospital";
import Service from "@/app/models/Service";

export const POST = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "hospital" && currentUser.role !== "admin") {
    return errorResponse("Only hospitals can create a profile.", 403);
  }

  const body = await req.json();

  const hospitalData = pickAllowedFields(body, ["name", "address", "services"]);

  const { name, address, services } = hospitalData;

  if (!name || !address) {
    return errorResponse("Please provide all required fields.", 400);
  }

  const existingProfile = await Hospital.exists({ user: currentUser._id });
  if (existingProfile) {
    return errorResponse(
      "A hospital profile already exists for this account.",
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

  const hospital = await Hospital.create({
    user: currentUser._id,
    name,
    address,
    services: validatedServices,
    verificationStatus: "pending",
  });

  await hospital.populate({
    path: "user",
    select: "name",
  });

  return successResponse({ hospital }, 201);
});
