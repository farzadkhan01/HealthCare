import apiHandler from "@/app/libs/apiHandler";
import Booking from "@/app/models/Booking";
import Review from "@/app/models/Review";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { pickAllowedFields, isValidObjectId } from "@/app/libs/validators";
import { reviewPopulateFields } from "@/app/libs/reviewQueries";
import { getCurrentUser } from "@/app/libs/auth";

export const POST = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "patient") {
    return errorResponse("Only patients can submit reviews.", 403);
  }

  const body = await req.json();

  const reviewData = pickAllowedFields(body, ["booking", "rating", "comment"]);
  const { booking, rating } = reviewData;

  if (!booking || rating === undefined) {
    return errorResponse("Booking and rating are required.", 400);
  }

  if (!isValidObjectId(booking)) {
    return errorResponse("Invalid booking ID.", 400);
  }

  const existingBooking = await Booking.findById(booking);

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
    ...reviewData,
    patient: currentUser._id,
    professional: existingBooking.professional,
  });

  await review.populate(reviewPopulateFields);

  return successResponse({ review }, 201);
});
