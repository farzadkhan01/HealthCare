import "@/app/models/User";
import "@/app/models/Service";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { isValidObjectId } from "@/app/libs/validators";
import { getCurrentUser } from "@/app/libs/auth";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const ALLOWED_STATUSES = ["approved", "rejected"];

const SELECT_BY_KEY = {
  professional:
    "user specialization qualification experience services verificationStatus createdAt updatedAt",
  hospital: "user name address services verificationStatus createdAt updatedAt",
  laboratory:
    "user name address services verificationStatus createdAt updatedAt",
};

const ADMIN_POPULATE = [
  { path: "user", select: "name email" },
  { path: "services", select: "name category isActive" },
];

export async function verifyProvider(
  req,
  paramsPromise,
  Model,
  label,
  responseKey,
) {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "admin") {
    return errorResponse("You are not authorized.", 403);
  }

  const limited = enforceModelRateLimit(
    req,
    "admin",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { id } = (await paramsPromise) || {};

  if (typeof id !== "string" || !isValidObjectId(id)) {
    return errorResponse(`Invalid ${label} ID.`, 400);
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid JSON request body.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return errorResponse("Invalid request payload.", 400);
  }

  const { verificationStatus } = body;

  if (
    typeof verificationStatus !== "string" ||
    !ALLOWED_STATUSES.includes(verificationStatus)
  ) {
    return errorResponse(
      "verificationStatus must be either 'approved' or 'rejected'.",
      400,
    );
  }

  const selectFields = SELECT_BY_KEY[responseKey] || "-__v";

  const record = await Model.findByIdAndUpdate(
    id,
    { verificationStatus },
    { new: true, runValidators: true },
  )
    .select(selectFields)
    .populate(ADMIN_POPULATE)
    .lean();

  if (!record) {
    return errorResponse(
      `${label[0].toUpperCase() + label.slice(1)} not found.`,
      404,
    );
  }

  const response = successResponse({ [responseKey]: record });
  response.headers.set("Cache-Control", "no-store");

  return response;
}
