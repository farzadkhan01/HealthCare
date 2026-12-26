import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/User";
import Hospital from "@/app/models/Hospital";
import Service from "@/app/models/Service";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { getCurrentUser } from "@/app/libs/auth";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const MAX_NAME_LENGTH = 160;
const MAX_ADDRESS_LENGTH = 300;
const OWNER_SELECT = "user name address services verificationStatus createdAt";

export const GET = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "hospital" && currentUser.role !== "admin") {
    return errorResponse("Only hospitals can access this profile.", 403);
  }

  const limited = enforceModelRateLimit(
    req,
    "hospitals",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const hospital = await Hospital.findOne({ user: currentUser._id })
    .select(OWNER_SELECT)
    .populate([
      { path: "user", select: "name -_id" },
      { path: "services", select: "name category" },
    ])
    .lean();

  return successResponse({ hospital: hospital || null });
});

export const POST = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "hospital" && currentUser.role !== "admin") {
    return errorResponse("Only hospitals can create a profile.", 403);
  }

  const limited = enforceModelRateLimit(
    req,
    "hospitals",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  let body;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid JSON request body.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return errorResponse("Invalid request payload.", 400);
  }

  const hospitalData = pickAllowedFields(body, ["name", "address", "services"]);
  const { name, address, services } = hospitalData;

  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.trim().length > MAX_NAME_LENGTH
  ) {
    return errorResponse(
      `Hospital name is required and must be under ${MAX_NAME_LENGTH} characters.`,
      400,
    );
  }

  if (
    typeof address !== "string" ||
    !address.trim() ||
    address.trim().length > MAX_ADDRESS_LENGTH
  ) {
    return errorResponse(
      `Address is required and must be under ${MAX_ADDRESS_LENGTH} characters.`,
      400,
    );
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
    if (services.some((id) => typeof id !== "string" || !isValidObjectId(id))) {
      return errorResponse("One or more service IDs are invalid.", 400);
    }
    const uniqueIds = Array.from(new Set(services));
    const activeServices = await Service.find({
      _id: { $in: uniqueIds },
      isActive: true,
    })
      .select("_id")
      .lean();
    if (activeServices.length !== uniqueIds.length) {
      return errorResponse(
        "One or more selected services do not exist or are inactive.",
        400,
      );
    }
    validatedServices = uniqueIds;
  }

  const hospital = await Hospital.create({
    user: currentUser._id,
    name: name.trim(),
    address: address.trim(),
    services: validatedServices,
    verificationStatus: "pending",
  });

  await hospital.populate([
    { path: "user", select: "name -_id" },
    { path: "services", select: "name category" },
  ]);

  return successResponse(
    {
      hospital: {
        _id: hospital._id,
        user: hospital.user,
        name: hospital.name,
        address: hospital.address,
        services: hospital.services,
        verificationStatus: hospital.verificationStatus,
        createdAt: hospital.createdAt,
      },
    },
    201,
  );
});
