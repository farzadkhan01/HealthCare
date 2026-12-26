import apiHandler from "@/app/libs/apiHandler";
import User from "@/app/models/User";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { getCurrentUser } from "@/app/libs/auth";
import {
  escapeRegex,
  parsePagination,
  parseSort,
} from "@/app/libs/queryOptions";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const MAX_SEARCH_LENGTH = 100;
const ALLOWED_ROLES = [
  "patient",
  "hospital",
  "professional",
  "laboratory",
  "admin",
];
const USER_SELECT = "name email phone role createdAt";

export const GET = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "admin") {
    return errorResponse("You are not authorized.", 403);
  }

  const limited = enforceModelRateLimit(
    req,
    "users",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role")?.trim();
  const search = searchParams.get("search")?.trim();

  const filter = {};

  if (role) {
    if (!ALLOWED_ROLES.includes(role)) {
      return errorResponse("Invalid role filter.", 400);
    }
    filter.role = role;
  }

  if (search) {
    if (search.length > MAX_SEARCH_LENGTH) {
      return errorResponse(
        `Search query cannot exceed ${MAX_SEARCH_LENGTH} characters.`,
        400,
      );
    }
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const { page, limit, skip } = parsePagination(searchParams, {
    defaultLimit: 25,
    maxLimit: 100,
  });
  const sort = parseSort(
    searchParams,
    ["createdAt", "name", "email", "role"],
    "-createdAt",
  );

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .select(USER_SELECT)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  return successResponse({
    results: users.length,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1,
    users,
  });
});
