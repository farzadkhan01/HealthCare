import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/User";
import "@/app/models/Professional";
import Booking from "@/app/models/Booking";
import Review from "@/app/models/Review";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { pickAllowedFields, isValidObjectId } from "@/app/libs/validators";
import { reviewPopulateFields } from "@/app/libs/reviewQueries";
import { getCurrentUser } from "@/app/libs/auth";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const MAX_COMMENT_LENGTH = 1000;

export const POST = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "patient") {
    return errorResponse("Only patients can submit reviews.", 403);
  }

  const limited = enforceModelRateLimit(
    req,
    "reviews",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  let body;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid JSON request body.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return errorResponse("Invalid request payload.", 400);
  }

  const reviewData = pickAllowedFields(body, ["booking", "rating", "comment"]);
  const { booking, rating, comment } = reviewData;

  if (!booking || rating === undefined) {
    return errorResponse("Booking and rating are required.", 400);
  }

  if (typeof booking !== "string" || !isValidObjectId(booking)) {
    return errorResponse("Invalid booking ID.", 400);
  }

  const ratingNum = Number(rating);
  if (
    (typeof rating !== "number" && typeof rating !== "string") ||
    rating === "" ||
    !Number.isInteger(ratingNum) ||
    ratingNum < 1 ||
    ratingNum > 5
  ) {
    return errorResponse("Rating must be an integer between 1 and 5.", 400);
  }

  let sanitizedComment;
  if (comment !== undefined && comment !== null) {
    if (typeof comment !== "string") {
      return errorResponse("Comment must be a string.", 400);
    }
    const trimmed = comment.trim();
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      return errorResponse(
        `Comment cannot exceed ${MAX_COMMENT_LENGTH} characters.`,
        400,
      );
    }
    if (trimmed.length > 0) {
      sanitizedComment = trimmed;
    }
  }

  const existingBooking = await Booking.findById(booking)
    .select("patient status professional")
    .lean();

  if (!existingBooking) {
    return errorResponse("Booking not found.", 404);
  }

  if (existingBooking.patient.toString() !== currentUser._id.toString()) {
    return errorResponse("This booking does not belong to you.", 403);
  }

  if (existingBooking.status !== "completed") {
    return errorResponse("Only completed bookings can be reviewed.", 400);
  }

  if (!existingBooking.professional) {
    return errorResponse("Only professional bookings can be reviewed.", 400);
  }

  const duplicateReview = await Review.exists({ booking });
  if (duplicateReview) {
    return errorResponse("A review already exists for this booking.", 409);
  }

  const review = await Review.create({
    booking,
    patient: currentUser._id,
    professional: existingBooking.professional,
    rating: ratingNum,
    ...(sanitizedComment !== undefined ? { comment: sanitizedComment } : {}),
  });

  await review.populate(reviewPopulateFields);

  return successResponse({ review }, 201);
});
