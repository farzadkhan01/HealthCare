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
  const minRatingRaw = searchParams.get("minRating");
  const maxRatingRaw = searchParams.get("maxRating");

  const filter = {};

  if (professional) {
    if (!isValidObjectId(professional)) {
      return errorResponse("Invalid professional ID.", 400);
    }
    filter.professional = professional;
  }

  if (minRatingRaw !== null || maxRatingRaw !== null) {
    const ratingFilter = {};
    if (minRatingRaw !== null && minRatingRaw !== "") {
      const minRating = Number(minRatingRaw);
      if (!Number.isFinite(minRating) || minRating < 1 || minRating > 5) {
        return errorResponse("Invalid minRating filter.", 400);
      }
      ratingFilter.$gte = minRating;
    }
    if (maxRatingRaw !== null && maxRatingRaw !== "") {
      const maxRating = Number(maxRatingRaw);
      if (!Number.isFinite(maxRating) || maxRating < 1 || maxRating > 5) {
        return errorResponse("Invalid maxRating filter.", 400);
      }
      ratingFilter.$lte = maxRating;
    }
    filter.rating = ratingFilter;
  }

  const { page, limit, skip } = parsePagination(searchParams);
  const sort = parseSort(searchParams, ["createdAt", "rating"], "-createdAt");

  const [total, reviews] = await Promise.all([
    Review.countDocuments(filter),
    populateReview(
      Review.find(filter).sort(sort).skip(skip).limit(limit),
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
