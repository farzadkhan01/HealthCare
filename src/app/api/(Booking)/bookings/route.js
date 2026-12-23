import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/Service";
import "@/app/models/User";
import Booking from "@/app/models/Booking";
import Professional from "@/app/models/Professional";
import Hospital from "@/app/models/Hospital";
import Laboratory from "@/app/models/Laboratory";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { populateBooking } from "@/app/libs/bookingQueries";
import { getCurrentUser } from "@/app/libs/auth";
import { parsePagination, parseSort } from "@/app/libs/queryOptions";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const ALLOWED_STATUSES = [
  "pending",
  "accepted",
  "rejected",
  "completed",
  "cancelled",
];

export const GET = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const limited = enforceModelRateLimit(
    req,
    "bookings",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  let roleFilter = null;

  if (currentUser.role === "admin") {
    roleFilter = {};
  } else if (currentUser.role === "patient") {
    roleFilter = { patient: currentUser._id };
  } else if (currentUser.role === "professional") {
    const profile = await Professional.findOne({ user: currentUser._id })
      .select("_id")
      .lean();
    roleFilter = profile ? { professional: profile._id } : null;
  } else if (currentUser.role === "hospital") {
    const profile = await Hospital.findOne({ user: currentUser._id })
      .select("_id")
      .lean();
    roleFilter = profile ? { hospital: profile._id } : null;
  } else if (currentUser.role === "laboratory") {
    const profile = await Laboratory.findOne({ user: currentUser._id })
      .select("_id")
      .lean();
    roleFilter = profile ? { laboratory: profile._id } : null;
  } else {
    return errorResponse("You are not authorized.", 403);
  }

  if (!roleFilter) {
    return successResponse({
      results: 0,
      total: 0,
      page: 1,
      totalPages: 1,
      bookings: [],
    });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const providerType = searchParams.get("providerType");

  const filter = { ...roleFilter };

  if (status) {
    if (!ALLOWED_STATUSES.includes(status)) {
      return errorResponse("Invalid booking status filter.", 400);
    }
    filter.status = status;
  }

  if (providerType) {
    if (providerType === "professional") {
      filter.professional = { $ne: null };
    } else if (providerType === "hospital") {
      filter.hospital = { $ne: null };
    } else if (providerType === "laboratory") {
      filter.laboratory = { $ne: null };
    } else {
      return errorResponse("Invalid providerType filter.", 400);
    }
  }

  const { page, limit, skip } = parsePagination(searchParams);
  const sort = parseSort(
    searchParams,
    ["bookingDate", "createdAt", "status"],
    "-createdAt",
  );

  const [total, bookings] = await Promise.all([
    Booking.countDocuments(filter),
    populateBooking(
      Booking.find(filter).sort(sort).skip(skip).limit(limit),
    ).lean(),
  ]);

  return successResponse({
    results: bookings.length,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1,
    bookings,
  });
});
