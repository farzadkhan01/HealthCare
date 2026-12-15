import apiHandler from "@/app/libs/apiHandler";
import Review from "@/app/models/Review";
import { successResponse } from "@/app/libs/apiResponse";
import { populateReview } from "@/app/libs/reviewQueries";

export const GET = apiHandler(async () => {
  const reviews = await populateReview(Review.find({})).lean();

  return successResponse({
    results: reviews.length,
    reviews,
  });
});
