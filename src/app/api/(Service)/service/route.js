import apiHandler from "@/app/libs/apiHandler";
import Service from "@/app/models/Service";
import { pickAllowedFields } from "@/app/libs/validators";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { getCurrentUser } from "@/app/libs/auth";
import { escapeRegex } from "@/app/libs/queryOptions";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const MAX_NAME_LENGTH = 160;
const MAX_CATEGORY_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 1000;

export const POST = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "admin") {
    return errorResponse("You are not authorized.", 403);
  }

  const limited = enforceModelRateLimit(
    req,
    "services",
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

  const serviceData = pickAllowedFields(body, [
    "name",
    "category",
    "description",
    "isActive",
  ]);

  const { name, category, description, isActive } = serviceData;

  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.trim().length > MAX_NAME_LENGTH
  ) {
    return errorResponse(
      `Name is required and must be under ${MAX_NAME_LENGTH} characters.`,
      400,
    );
  }

  if (
    typeof category !== "string" ||
    !category.trim() ||
    category.trim().length > MAX_CATEGORY_LENGTH
  ) {
    return errorResponse(
      `Category is required and must be under ${MAX_CATEGORY_LENGTH} characters.`,
      400,
    );
  }

  let sanitizedDescription = "";
  if (description !== undefined && description !== null) {
    if (typeof description !== "string") {
      return errorResponse("Description must be a string.", 400);
    }
    const trimmedDesc = description.trim();
    if (trimmedDesc.length > MAX_DESCRIPTION_LENGTH) {
      return errorResponse(
        `Description cannot exceed ${MAX_DESCRIPTION_LENGTH} characters.`,
        400,
      );
    }
    sanitizedDescription = trimmedDesc;
  }

  let sanitizedIsActive = true;
  if (isActive !== undefined) {
    if (typeof isActive !== "boolean") {
      return errorResponse("isActive must be a boolean.", 400);
    }
    sanitizedIsActive = isActive;
  }

  const trimmedName = name.trim();
  const existing = await Service.exists({
    name: new RegExp(`^${escapeRegex(trimmedName)}$`, "i"),
  });
  if (existing) {
    return errorResponse("A service with this name already exists.", 409);
  }

  const service = await Service.create({
    name: trimmedName,
    category: category.trim(),
    description: sanitizedDescription,
    isActive: sanitizedIsActive,
  });

  return successResponse(
    {
      service: {
        _id: service._id,
        name: service.name,
        category: service.category,
        description: service.description,
        isActive: service.isActive,
        createdAt: service.createdAt,
      },
    },
    201,
  );
});
