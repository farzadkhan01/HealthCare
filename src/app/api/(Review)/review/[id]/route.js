import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/User";
import "@/app/models/Professional";
import Review from "@/app/models/Review";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { populateReview } from "@/app/libs/reviewQueries";
import { getCurrentUser } from "@/app/libs/auth";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const MAX_COMMENT_LENGTH = 1000;

// GET single review (public)
export const GET = apiHandler(async (req, { params }) => {
  const limited = enforceModelRateLimit(req, "reviews");
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid review ID.", 400);
  }

  const review = await populateReview(
    Review.findById(id).select(
      "patient professional booking rating comment createdAt",
    ),
  ).lean();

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

  const limited = enforceModelRateLimit(
    req,
    "reviews",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid review ID.", 400);
  }

  const existingReview = await Review.findById(id).select("patient").lean();

  if (!existingReview) {
    return errorResponse("Review not found.", 404);
  }

  if (existingReview.patient.toString() !== currentUser._id.toString()) {
    return errorResponse("You are not authorized to update this review.", 403);
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid JSON request body.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return errorResponse("Invalid request payload.", 400);
  }

  const rawUpdate = pickAllowedFields(body, ["rating", "comment"]);
  const updateData = {};

  if (rawUpdate.rating !== undefined) {
    const ratingNum = Number(rawUpdate.rating);
    if (
      (typeof rawUpdate.rating !== "number" &&
        typeof rawUpdate.rating !== "string") ||
      rawUpdate.rating === "" ||
      !Number.isInteger(ratingNum) ||
      ratingNum < 1 ||
      ratingNum > 5
    ) {
      return errorResponse("Rating must be an integer between 1 and 5.", 400);
    }
    updateData.rating = ratingNum;
  }

  if (rawUpdate.comment !== undefined) {
    if (rawUpdate.comment === null) {
      updateData.comment = "";
    } else if (typeof rawUpdate.comment !== "string") {
      return errorResponse("Comment must be a string.", 400);
    } else {
      const trimmed = rawUpdate.comment.trim();
      if (trimmed.length > MAX_COMMENT_LENGTH) {
        return errorResponse(
          `Comment cannot exceed ${MAX_COMMENT_LENGTH} characters.`,
          400,
        );
      }
      updateData.comment = trimmed;
    }
  }

  if (Object.keys(updateData).length === 0) {
    return errorResponse("Please provide rating or comment to update.", 400);
  }

  const review = await populateReview(
    Review.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).select("patient professional booking rating comment createdAt"),
  ).lean();

  return successResponse({ review });
});

// DELETE review (owner or admin)
export const DELETE = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const limited = enforceModelRateLimit(
    req,
    "reviews",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid review ID.", 400);
  }

  const existingReview = await Review.findById(id).select("patient").lean();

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
