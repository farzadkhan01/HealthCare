import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/Service";
import Hospital from "@/app/models/Hospital";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId } from "@/app/libs/validators";
import {
  escapeRegex,
  parsePagination,
  parseSort,
} from "@/app/libs/queryOptions";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const MAX_SEARCH_LENGTH = 100;

export const GET = apiHandler(async (req) => {
  const limited = enforceModelRateLimit(req, "hospitals");
  if (limited) return limited;

  const { searchParams } = new URL(req.url);
  const service = searchParams.get("service");
  const search = searchParams.get("search")?.trim();

  const filter = { verificationStatus: "approved" };

  if (service) {
    if (!isValidObjectId(service)) {
      return errorResponse("Invalid service ID.", 400);
    }
    filter.services = service;
  }

  if (search) {
    if (search.length > MAX_SEARCH_LENGTH) {
      return errorResponse(
        `Search query cannot exceed ${MAX_SEARCH_LENGTH} characters.`,
        400,
      );
    }
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: rx }, { address: rx }];
  }

  const { page, limit, skip } = parsePagination(searchParams);
  const sort = parseSort(
    searchParams,
    ["createdAt", "name", "address"],
    "-createdAt",
  );

  const [total, hospitals] = await Promise.all([
    Hospital.countDocuments(filter),
    Hospital.find(filter)
      .select("name address services verificationStatus createdAt")
      .populate({
        path: "services",
        select: "name category",
        match: { isActive: true },
      })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  return successResponse({
    results: hospitals.length,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1,
    hospitals,
  });
});
