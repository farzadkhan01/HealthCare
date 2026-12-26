import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/Service";
import "@/app/models/User";
import Professional from "@/app/models/Professional";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId } from "@/app/libs/validators";
import {
  escapeRegex,
  parsePagination,
  parseSort,
} from "@/app/libs/queryOptions";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";
import { populateProfessional } from "@/app/libs/professionalQuaries";

const MAX_SEARCH_LENGTH = 100;

export const GET = apiHandler(async (req) => {
  const limited = enforceModelRateLimit(req, "professionals");
  if (limited) return limited;

  const { searchParams } = new URL(req.url);
  const service = searchParams.get("service");
  const search = searchParams.get("search")?.trim();
  const minExperienceRaw = searchParams.get("minExperience");

  const filter = { verificationStatus: "approved" };

  if (service) {
    if (!isValidObjectId(service)) {
      return errorResponse("Invalid service ID.", 400);
    }
    filter.services = service;
  }

  if (minExperienceRaw !== null && minExperienceRaw !== "") {
    const minExperience = Number(minExperienceRaw);
    if (!Number.isFinite(minExperience) || minExperience < 0) {
      return errorResponse("Invalid minExperience filter.", 400);
    }
    filter.experience = { $gte: minExperience };
  }

  if (search) {
    if (search.length > MAX_SEARCH_LENGTH) {
      return errorResponse(
        `Search query cannot exceed ${MAX_SEARCH_LENGTH} characters.`,
        400,
      );
    }
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ specialization: rx }, { qualification: rx }];
  }

  const { page, limit, skip } = parsePagination(searchParams);
  const sort = parseSort(
    searchParams,
    ["createdAt", "experience", "specialization"],
    "-createdAt",
  );

  const [total, professionals] = await Promise.all([
    Professional.countDocuments(filter),
    populateProfessional(
      Professional.find(filter)
        .select(
          "user specialization qualification experience services verificationStatus createdAt",
        )
        .sort(sort)
        .skip(skip)
        .limit(limit),
    ).lean(),
  ]);

  return successResponse({
    results: professionals.length,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1,
    professionals,
  });
});
