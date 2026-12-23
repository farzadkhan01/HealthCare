import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { isValidObjectId } from "@/app/libs/validators";
import { getCurrentUser } from "@/app/libs/auth";

const ALLOWED_STATUSES = ["approved", "rejected"];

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

  const { id } = await paramsPromise;

  if (!isValidObjectId(id)) {
    return errorResponse(`Invalid ${label} ID.`, 400);
  }

  const body = await req.json();
  const { verificationStatus } = body;

  if (!ALLOWED_STATUSES.includes(verificationStatus)) {
    return errorResponse(
      "verificationStatus must be either 'approved' or 'rejected'.",
      400,
    );
  }

  const record = await Model.findByIdAndUpdate(
    id,
    { verificationStatus },
    { new: true, runValidators: true },
  );

  if (!record) {
    return errorResponse(
      `${label[0].toUpperCase() + label.slice(1)} not found.`,
      404,
    );
  }

  return successResponse({ [responseKey]: record });
}
