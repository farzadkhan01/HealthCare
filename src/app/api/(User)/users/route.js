import apiHandler from "@/app/libs/apiHandler";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import User from "@/app/models/User";
import { getCurrentUser } from "@/app/libs/auth";

export const GET = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "admin") {
    return errorResponse("You are not authorized.", 403);
  }

  const users = await User.find({}).select("-password").lean();

  return successResponse({
    data: { users },
  });
});
