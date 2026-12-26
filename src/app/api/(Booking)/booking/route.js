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

  const serviceIdStr = service.toString();

  if (professional) {
    if (!isValidObjectId(professional)) {
      return errorResponse("Invalid professional ID.", 400);
    }

    const provider = await Professional.findById(professional)
      .select("verificationStatus services")
      .lean();

    if (!provider) {
      return errorResponse("Professional not found.", 404);
    }

    if (provider.verificationStatus !== "approved") {
      return errorResponse("Selected professional is not verified.", 400);
    }

    const offersService = (provider.services || []).some(
      (id) => id.toString() === serviceIdStr,
    );

    if (!offersService) {
      return errorResponse(
        "Selected professional does not offer this service.",
        400,
      );
    }
  }

  if (hospital) {
    if (!isValidObjectId(hospital)) {
      return errorResponse("Invalid hospital ID.", 400);
    }

    const provider = await Hospital.findById(hospital)
      .select("verificationStatus services")
      .lean();

    if (!provider) {
      return errorResponse("Hospital not found.", 404);
    }

    if (provider.verificationStatus !== "approved") {
      return errorResponse("Selected hospital is not verified.", 400);
    }

    const offersService = (provider.services || []).some(
      (id) => id.toString() === serviceIdStr,
    );

    if (!offersService) {
      return errorResponse(
        "Selected hospital does not offer this service.",
        400,
      );
    }
  }

  if (laboratory) {
    if (!isValidObjectId(laboratory)) {
      return errorResponse("Invalid laboratory ID.", 400);
    }

    const provider = await Laboratory.findById(laboratory)
      .select("verificationStatus services")
      .lean();

    if (!provider) {
      return errorResponse("Laboratory not found.", 404);
    }

    if (provider.verificationStatus !== "approved") {
      return errorResponse("Selected laboratory is not verified.", 400);
    }

    const offersService = (provider.services || []).some(
      (id) => id.toString() === serviceIdStr,
    );

    if (!offersService) {
      return errorResponse(
        "Selected laboratory does not offer this service.",
        400,
      );
    }
  }

  const booking = await Booking.create({
    ...bookingData,
    patient: currentUser._id,
    status: "pending",
  });

  await booking.populate(bookingPopulateFields);

  return successResponse({ booking }, 201);
});
