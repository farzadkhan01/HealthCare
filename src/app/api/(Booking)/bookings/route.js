import apiHandler from "@/app/libs/apiHandler";
import Booking from "@/app/models/Booking";
import { successResponse } from "@/app/libs/apiResponse";
import { populateBooking } from "@/app/libs/bookingQueries";

export const GET = apiHandler(async () => {
  const bookings = await populateBooking(Booking.find({})).lean();

  return successResponse({
    results: bookings.length,
    bookings,
  });
});
