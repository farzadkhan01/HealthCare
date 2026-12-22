import apiHandler from "@/app/libs/apiHandler";
import Review from "@/app/models/Review";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { populateReview } from "@/app/libs/reviewQueries";
import { getCurrentUser } from "@/app/libs/auth";

// GET single review (public)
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

// UPDATE review (owner only)
export const PATCH = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid review ID.", 400);
  }

  const existingReview = await Review.findById(id);

  if (!existingReview) {
    return errorResponse("Review not found.", 404);
  }

  if (existingReview.patient.toString() !== currentUser._id.toString()) {
    return errorResponse("You are not authorized to update this review.", 403);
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

  return successResponse({ review });
});

// DELETE review (owner or admin)
export const DELETE = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid review ID.", 400);
  }

  const existingReview = await Review.findById(id).lean();

  if (!existingReview) {
    return errorResponse("Review not found.", 404);
  }

  const isOwner =
    existingReview.patient.toString() === currentUser._id.toString();
  const isAdmin = currentUser.role === "admin";

  if (!isOwner && !isAdmin) {
    return errorResponse("You are not authorized to delete this review.", 403);
  }

  await Review.findByIdAndDelete(id);

  return successResponse({
    message: "Review deleted successfully.",
  });
});
