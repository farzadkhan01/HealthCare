import apiHandler from "@/app/libs/apiHandler";
import Booking from "@/app/models/Booking";
import Professional from "@/app/models/Professional";
import Hospital from "@/app/models/Hospital";
import Laboratory from "@/app/models/Laboratory";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { populateBooking } from "@/app/libs/bookingQueries";
import { getCurrentUser } from "@/app/libs/auth";

export const GET = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  let filter = null;

  if (currentUser.role === "admin") {
    filter = {};
  } else if (currentUser.role === "patient") {
    filter = { patient: currentUser._id };
  } else if (currentUser.role === "professional") {
    const profile = await Professional.findOne({ user: currentUser._id })
      .select("_id")
      .lean();
    filter = profile ? { professional: profile._id } : null;
  } else if (currentUser.role === "hospital") {
    const profile = await Hospital.findOne({ user: currentUser._id })
      .select("_id")
      .lean();
    filter = profile ? { hospital: profile._id } : null;
  } else if (currentUser.role === "laboratory") {
    const profile = await Laboratory.findOne({ user: currentUser._id })
      .select("_id")
      .lean();
    filter = profile ? { laboratory: profile._id } : null;
  } else {
    return errorResponse("You are not authorized.", 403);
  }

  if (!filter) {
    return successResponse({
      results: 0,
      bookings: [],
    });
  }

  const bookings = await populateBooking(Booking.find(filter)).lean();

  return successResponse({
    results: bookings.length,
    bookings,
  });
});
