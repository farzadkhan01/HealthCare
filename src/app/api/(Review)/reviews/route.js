import apiHandler from "@/app/libs/apiHandler";
import Review from "@/app/models/Review";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { populateReview } from "@/app/libs/reviewQueries";
import { isValidObjectId } from "mongoose";

export const GET = apiHandler(async (req) => {
  const { searchParams } = new Url(req.url);
  const professional = searchParams.get("professional");

  const filter = {};
  if (professional) {
    if (!isValidObjectId(professional)) {
      return errorResponse("Invalid professional ID.", 400);
    }
    filter.professional = professional;
  }

  const reviews = await populateReview(Review.find(filter))
    .sort({ createdAt: -1 })
    .lean();

  return successResponse({
    results: reviews.length,
    reviews,
  });
});
