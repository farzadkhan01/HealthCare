import apiHandler from "@/app/libs/apiHandler";
import User from "@/app/models/User";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { getCurrentUser } from "@/app/libs/auth";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

const USER_SELECT = "name email phone role createdAt";

export const GET = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const limited = enforceModelRateLimit(
    req,
    "users",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const user = await User.findById(currentUser._id).select(USER_SELECT).lean();

  if (!user) {
    return errorResponse("User not found.", 404);
  }

  return successResponse({ user });
});
