import apiHandler from "@/app/libs/apiHandler";
import Review from "@/app/models/Review";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { populateReview } from "@/app/libs/reviewQueries";

// GET single review
export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid review ID.", 400);
  }

  const review = await populateReview(Review.findById(id)).lean();

  if (!review) {
    return errorResponse("Review not found.", 404);
  }

  return successResponse({ review });
});

// UPDATE review
export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid review ID.", 400);
  }

  const body = await req.json();

  const updateData = pickAllowedFields(body, ["rating", "comment"]);

  if (Object.keys(updateData).length === 0) {
    return errorResponse("Please provide rating or comment to update.", 400);
  }

  const review = await populateReview(
    Review.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }),
  );

  if (!review) {
    return errorResponse("Review not found.", 404);
  }

  return successResponse({ review });
});

// DELETE review
export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid review ID.", 400);
  }

  const review = await Review.findByIdAndDelete(id);

  if (!review) {
    return errorResponse("Review not found.", 404);
  }

  return successResponse({
    message: "Review deleted successfully.",
  });
});
