import apiHandler from "@/app/libs/apiHandler";
import Service from "@/app/models/Service";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import {
  escapeRegex,
  parsePagination,
  parseSort,
} from "@/app/libs/queryOptions";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

export const GET = apiHandler(async (req) => {
  const limited = enforceModelRateLimit(req, "services");
  if (limited) return limited;

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category")?.trim();
  const search = searchParams.get("search")?.trim();
  const isActiveParam = searchParams.get("isActive");

  const filter = {};

  if (isActiveParam === "false") {
    filter.isActive = false;
  } else if (isActiveParam === "all") {
    // no isActive filter
  } else {
    filter.isActive = true;
  }

  if (category) {
    filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  }

  if (search) {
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
    Service.find(filter).sort(sort).skip(skip).limit(limit).lean(),
  ]);

  return successResponse({
    results: services.length,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1,
    services,
  });
});
