import apiHandler from "@/app/libs/apiHandler";
import Booking from "@/app/models/Booking";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { pickAllowedFields } from "@/app/libs/validators";
import { bookingPopulateFields } from "@/app/libs/bookingQueries";

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  const bookingData = pickAllowedFields(body, [
    "patient",
    "professional",
    "hospital",
    "laboratory",
    "service",
    "bookingDate",
    "address",
  ]);

  const { patient, professional, hospital, laboratory, bookingDate, address } =
    bookingData;

  if (!patient || !bookingDate || !address) {
    return errorResponse("Please provide all required fields.", 400);
  }

  const providerCount = [professional, hospital, laboratory].filter(
    Boolean,
  ).length;

  if (providerCount !== 1) {
    return errorResponse("A booking must have exactly one provider.", 400);
  }

  const booking = await Booking.create(bookingData);

  await booking.populate(bookingPopulateFields);

  return successResponse({ booking }, 201);
});
