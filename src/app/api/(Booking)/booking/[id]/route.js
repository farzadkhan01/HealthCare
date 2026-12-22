import apiHandler from "@/app/libs/apiHandler";
import Booking from "@/app/models/Booking";
import Professional from "@/app/models/Professional";
import Hospital from "@/app/models/Hospital";
import Laboratory from "@/app/models/Laboratory";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { populateBooking } from "@/app/libs/bookingQueries";
import { getCurrentUser } from "@/app/libs/auth";

async function getBookingAccess(currentUser, booking) {
  if (currentUser.role === "admin") {
    return { isAdmin: true, isPatientOwner: false, isAssignedProvider: false };
  }

  const isPatientOwner =
    booking.patient?.toString() === currentUser._id.toString();

  let isAssignedProvider = false;

  if (currentUser.role === "professional" && booking.professional) {
    const profile = await Professional.findOne({ user: currentUser._id })
      .select("_id")
      .lean();
    isAssignedProvider =
      Boolean(profile) &&
      profile._id.toString() === booking.professional.toString();
  } else if (currentUser.role === "hospital" && booking.hospital) {
    const profile = await Hospital.findOne({ user: currentUser._id })
      .select("_id")
      .lean();
    isAssignedProvider =
      Boolean(profile) &&
      profile._id.toString() === booking.hospital.toString();
  } else if (currentUser.role === "laboratory" && booking.laboratory) {
    const profile = await Laboratory.findOne({ user: currentUser._id })
      .select("_id")
      .lean();
    isAssignedProvider =
      Boolean(profile) &&
      profile._id.toString() === booking.laboratory.toString();
  }

  return { isAdmin: false, isPatientOwner, isAssignedProvider };
}

// GET single booking
export const GET = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid booking ID.", 400);
  }

  const booking = await Booking.findById(id).lean();

  if (!booking) {
    return errorResponse("Booking not found.", 404);
  }

  const { isAdmin, isPatientOwner, isAssignedProvider } =
    await getBookingAccess(currentUser, booking);

  if (!isAdmin && !isPatientOwner && !isAssignedProvider) {
    return errorResponse("You are not authorized.", 403);
  }

  const populated = await populateBooking(Booking.findById(id)).lean();

  return successResponse({ booking: populated });
});

// UPDATE booking
export const PATCH = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid booking ID.", 400);
  }

  const existing = await Booking.findById(id);

  if (!existing) {
    return errorResponse("Booking not found.", 404);
  }

  const { isAdmin, isPatientOwner, isAssignedProvider } =
    await getBookingAccess(currentUser, existing);

  if (!isAdmin && !isPatientOwner && !isAssignedProvider) {
    return errorResponse("You are not authorized.", 403);
  }

  const body = await req.json();
  const rawUpdate = pickAllowedFields(body, [
    "bookingDate",
    "address",
    "status",
  ]);

  if (Object.keys(rawUpdate).length === 0) {
    return errorResponse("Please provide valid fields to update.", 400);
  }

  const updateData = {};

  if (isAdmin) {
    Object.assign(updateData, rawUpdate);
  } else if (isPatientOwner) {
    if (rawUpdate.status !== undefined) {
      if (rawUpdate.status !== "cancelled") {
        return errorResponse(
          "Patients can only cancel their own bookings.",
          403,
        );
      }
      updateData.status = "cancelled";
    }
    if (
      rawUpdate.bookingDate !== undefined ||
      rawUpdate.address !== undefined
    ) {
      if (existing.status !== "pending") {
        return errorResponse(
          "Booking details can only be updated while pending.",
          400,
        );
      }
      if (rawUpdate.bookingDate !== undefined) {
        updateData.bookingDate = rawUpdate.bookingDate;
      }
      if (rawUpdate.address !== undefined) {
        updateData.address = rawUpdate.address;
      }
    }
  } else if (isAssignedProvider) {
    if (
      rawUpdate.bookingDate !== undefined ||
      rawUpdate.address !== undefined
    ) {
      return errorResponse(
        "Providers cannot modify booking date or address.",
        403,
      );
    }
    if (rawUpdate.status !== undefined) {
      const providerStatuses = [
        "accepted",
        "rejected",
        "completed",
        "cancelled",
      ];
      if (!providerStatuses.includes(rawUpdate.status)) {
        return errorResponse("Invalid booking status.", 400);
      }
      updateData.status = rawUpdate.status;
    }
  }

  if (Object.keys(updateData).length === 0) {
    return errorResponse("No permitted fields to update.", 403);
  }

  const updated = await populateBooking(
    Booking.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }),
  );

  return successResponse({ booking: updated });
});

// DELETE booking
export const DELETE = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid booking ID.", 400);
  }

  const existing = await Booking.findById(id).lean();

  if (!existing) {
    return errorResponse("Booking not found.", 404);
  }

  const { isAdmin, isPatientOwner } = await getBookingAccess(
    currentUser,
    existing,
  );

  if (!isAdmin && !isPatientOwner) {
    return errorResponse("You are not authorized.", 403);
  }

  await Booking.findByIdAndDelete(id);

  return successResponse({
    message: "Booking deleted successfully.",
  });
});
