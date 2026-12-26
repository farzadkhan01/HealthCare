import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/User";
import "@/app/models/Professional";
import Review from "@/app/models/Review";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId } from "@/app/libs/validators";
import { populateReview } from "@/app/libs/reviewQueries";
import { parsePagination, parseSort } from "@/app/libs/queryOptions";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

export const GET = apiHandler(async (req) => {
  const limited = enforceModelRateLimit(req, "reviews");
  if (limited) return limited;

  const { searchParams } = new URL(req.url);
  const professional = searchParams.get("professional");
  const minRatingRaw = searchParams.get("minRating")?.trim() ?? "";
  const maxRatingRaw = searchParams.get("maxRating")?.trim() ?? "";

  const filter = {};

  if (professional) {
    if (!isValidObjectId(professional)) {
      return errorResponse("Invalid professional ID.", 400);
    }
    filter.professional = professional;
  }

  const ratingFilter = {};

  if (minRatingRaw !== "") {
    const minRating = Number(minRatingRaw);
    if (!Number.isFinite(minRating) || minRating < 1 || minRating > 5) {
      return errorResponse("Invalid minRating filter.", 400);
    }
    ratingFilter.$gte = minRating;
  }

  if (maxRatingRaw !== "") {
    const maxRating = Number(maxRatingRaw);
    if (!Number.isFinite(maxRating) || maxRating < 1 || maxRating > 5) {
      return errorResponse("Invalid maxRating filter.", 400);
    }
    ratingFilter.$lte = maxRating;
  }

  if (
    ratingFilter.$gte !== undefined &&
    ratingFilter.$lte !== undefined &&
    ratingFilter.$gte > ratingFilter.$lte
  ) {
    return errorResponse("minRating cannot be greater than maxRating.", 400);
  }

  if (Object.keys(ratingFilter).length > 0) {
    filter.rating = ratingFilter;
  }

  const { page, limit, skip } = parsePagination(searchParams);
  const sort = parseSort(searchParams, ["createdAt", "rating"], "-createdAt");

  const [total, reviews] = await Promise.all([
    Review.countDocuments(filter),
    populateReview(
      Review.find(filter)
        .select("patient professional booking rating comment createdAt")
        .sort(sort)
        .skip(skip)
        .limit(limit),
    ).lean(),
  ]);

  return successResponse({
    results: reviews.length,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1,
    reviews,
  });
});
