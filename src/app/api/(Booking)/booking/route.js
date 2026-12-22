import apiHandler from "@/app/libs/apiHandler";
import Booking from "@/app/models/Booking";
import Service from "@/app/models/Service";
import Professional from "@/app/models/Professional";
import Hospital from "@/app/models/Hospital";
import Laboratory from "@/app/models/Laboratory";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { bookingPopulateFields } from "@/app/libs/bookingQueries";
import { getCurrentUser } from "@/app/libs/auth";

export const POST = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "patient") {
    return errorResponse("Only patients can create bookings.", 403);
  }

  const body = await req.json();

  const bookingData = pickAllowedFields(body, [
    "professional",
    "hospital",
    "laboratory",
    "service",
    "bookingDate",
    "address",
  ]);

  const { professional, hospital, laboratory, service, bookingDate, address } =
    bookingData;

  if (!service || !bookingDate || !address) {
    return errorResponse("Please provide all required fields.", 400);
  }

  if (!isValidObjectId(service)) {
    return errorResponse("Invalid service ID.", 400);
  }

  const providerCount = [professional, hospital, laboratory].filter(
    Boolean,
  ).length;

  if (providerCount !== 1) {
    return errorResponse("A booking must have exactly one provider.", 400);
  }

  const serviceDoc = await Service.findById(service).select("isActive").lean();
  if (!serviceDoc || serviceDoc.isActive === false) {
    return errorResponse("Selected service is not available.", 400);
  }

  if (professional) {
    if (!isValidObjectId(professional)) {
      return errorResponse("Invalid professional ID.", 400);
    }
    const exists = await Professional.exists({ _id: professional });
    if (!exists) return errorResponse("Professional not found.", 404);
  }

  if (hospital) {
    if (!isValidObjectId(hospital)) {
      return errorResponse("Invalid hospital ID.", 400);
    }
    const exists = await Hospital.exists({ _id: hospital });
    if (!exists) return errorResponse("Hospital not found.", 404);
  }

  if (laboratory) {
    if (!isValidObjectId(laboratory)) {
      return errorResponse("Invalid laboratory ID.", 400);
    }
    const exists = await Laboratory.exists({ _id: laboratory });
    if (!exists) return errorResponse("Laboratory not found.", 404);
  }

  const booking = await Booking.create({
    ...bookingData,
    patient: currentUser._id,
    status: "pending",
  });

  await booking.populate(bookingPopulateFields);

  return successResponse({ booking }, 201);
});
