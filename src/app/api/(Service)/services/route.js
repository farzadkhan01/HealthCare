import apiHandler from "@/app/libs/apiHandler";
import Service from "@/app/models/Service";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { getCurrentUser } from "@/app/libs/auth";
import {
  escapeRegex,
  parsePagination,
  parseSort,
} from "@/app/libs/queryOptions";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const MAX_SEARCH_LENGTH = 100;
const MAX_CATEGORY_LENGTH = 100;
const PUBLIC_SELECT = "name category description isActive createdAt";

export const GET = apiHandler(async (req) => {
  const limited = enforceModelRateLimit(req, "services");
  if (limited) return limited;

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category")?.trim();
  const search = searchParams.get("search")?.trim();
  const isActiveParam = searchParams.get("isActive")?.trim() ?? "";

  const filter = {};

  if (isActiveParam === "false" || isActiveParam === "all") {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return errorResponse("You are not authenticated.", 401);
    }
    if (currentUser.role !== "admin") {
      return errorResponse("Only admins can view inactive services.", 403);
    }
    if (isActiveParam === "false") {
      filter.isActive = false;
    }
  } else if (isActiveParam === "" || isActiveParam === "true") {
    filter.isActive = true;
  } else {
    return errorResponse("Invalid isActive filter.", 400);
  }

  if (category) {
    if (category.length > MAX_CATEGORY_LENGTH) {
      return errorResponse(
        `Category filter cannot exceed ${MAX_CATEGORY_LENGTH} characters.`,
        400,
      );
    }
    filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  }

  if (search) {
    if (search.length > MAX_SEARCH_LENGTH) {
      return errorResponse(
        `Search query cannot exceed ${MAX_SEARCH_LENGTH} characters.`,
        400,
      );
    }
    filter.name = new RegExp(escapeRegex(search), "i");
  }

  const { page, limit, skip } = parsePagination(searchParams, {
    defaultLimit: 25,
    maxLimit: 100,
  });
  const sort = parseSort(
    searchParams,
    ["name", "category", "createdAt"],
    "name",
  );

  const [total, services] = await Promise.all([
    Service.countDocuments(filter),
    Service.find(filter)
      .select(PUBLIC_SELECT)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  return successResponse({
    results: services.length,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1,
    services,
  });
});
