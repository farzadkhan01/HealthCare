import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/User";
import Professional from "@/app/models/Professional";
import Service from "@/app/models/Service";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { getCurrentUser } from "@/app/libs/auth";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const MAX_TEXT_LENGTH = 160;
const MAX_EXPERIENCE_YEARS = 80;

export const GET = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "professional" && currentUser.role !== "admin") {
    return errorResponse("Only professionals can access this profile.", 403);
  }

  const limited = enforceModelRateLimit(
    req,
    "professionals",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const professional = await Professional.findOne({ user: currentUser._id })
    .select(
      "user specialization qualification experience services verificationStatus createdAt",
    )
    .populate([
      { path: "user", select: "name" },
      { path: "services", select: "name category" },
    ])
    .lean();

  return successResponse({ professional: professional || null });
});

export const POST = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "professional" && currentUser.role !== "admin") {
    return errorResponse("Only professionals can create a profile.", 403);
  }

  const limited = enforceModelRateLimit(
    req,
    "professionals",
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

  const professionalData = pickAllowedFields(body, [
    "specialization",
    "qualification",
    "experience",
    "services",
  ]);

  const { specialization, qualification, experience, services } =
    professionalData;

  if (
    typeof qualification !== "string" ||
    !qualification.trim() ||
    qualification.trim().length > MAX_TEXT_LENGTH
  ) {
    return errorResponse(
      `Qualification is required and must be under ${MAX_TEXT_LENGTH} characters.`,
      400,
    );
  }

  if (specialization !== undefined) {
    if (
      typeof specialization !== "string" ||
      !specialization.trim() ||
      specialization.trim().length > MAX_TEXT_LENGTH
    ) {
      return errorResponse(
        `Specialization must be a non-empty string under ${MAX_TEXT_LENGTH} characters.`,
        400,
      );
    }
  }

  if (experience === undefined || experience === null || experience === "") {
    return errorResponse("Qualification and experience are required.", 400);
  }

  const expNum = Number(experience);
  if (!Number.isFinite(expNum) || expNum < 0 || expNum > MAX_EXPERIENCE_YEARS) {
    return errorResponse(
      `Experience must be a number between 0 and ${MAX_EXPERIENCE_YEARS} years.`,
      400,
    );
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
    const uniqueIds = Array.from(new Set(services.map(String)));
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

  const professional = await Professional.create({
    user: currentUser._id,
    ...(specialization !== undefined
      ? { specialization: specialization.trim() }
      : {}),
    qualification: qualification.trim(),
    experience: expNum,
    services: validatedServices,
    verificationStatus: "pending",
  });

  await professional.populate([
    { path: "user", select: "name" },
    { path: "services", select: "name category" },
  ]);

  return successResponse({ professional }, 201);
});
