import apiHandler from "@/app/libs/apiHandler";
import Booking from "@/app/models/Booking";
import Review from "@/app/models/Review";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { pickAllowedFields, isValidObjectId } from "@/app/libs/validators";
import { reviewPopulateFields } from "@/app/libs/reviewQueries";

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  const reviewData = pickAllowedFields(body, [
    "patient",
    "booking",
    "rating",
    "comment",
  ]);

  const { patient, booking, rating } = reviewData;

  if (!patient || !booking || rating === undefined) {
    return errorResponse("Patient, booking, and rating are required.", 400);
  }

  if (!isValidObjectId(patient) || !isValidObjectId(booking)) {
    return errorResponse("Invalid patient or booking ID.", 400);
  }

  const existingBooking = await Booking.findById(booking);

  if (!existingBooking) {
    return errorResponse("Booking not found.", 404);
  }

  if (existingBooking.status !== "completed") {
    return errorResponse("Only completed bookings can be reviewed.", 400);
  }

  if (existingBooking.patient.toString() !== patient) {
    return errorResponse("This booking does not belong to this patient.", 403);
  }

  if (!existingBooking.professional) {
    return errorResponse("Only professional bookings can be reviewed.", 400);
  }

  const review = await Review.create({
    ...reviewData,
    professional: existingBooking.professional,
  });

  await review.populate(reviewPopulateFields);

  return successResponse({ review }, 201);
});
