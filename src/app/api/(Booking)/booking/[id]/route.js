import apiHandler from "@/app/libs/apiHandler";
import Booking from "@/app/models/Booking";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { populateBooking } from "@/app/libs/bookingQueries";

// GET single booking
export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid booking ID.", 400);
  }

  const booking = await populateBooking(Booking.findById(id)).lean();

  if (!booking) {
    return errorResponse("Booking not found.", 404);
  }

  return successResponse({ booking });
});

// UPDATE booking
export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid booking ID.", 400);
  }

  const body = await req.json();

  const updateData = pickAllowedFields(body, [
    "bookingDate",
    "address",
    "status",
  ]);

  if (Object.keys(updateData).length === 0) {
    return errorResponse("Please provide valid fields to update.", 400);
  }

  const booking = await populateBooking(
    Booking.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }),
  );

  if (!booking) {
    return errorResponse("Booking not found.", 404);
  }

  return successResponse({ booking });
});

// DELETE booking
export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid booking ID.", 400);
  }

  const booking = await Booking.findByIdAndDelete(id);

  if (!booking) {
    return errorResponse("Booking not found.", 404);
  }

  return successResponse({
    message: "Booking deleted successfully.",
  });
});
