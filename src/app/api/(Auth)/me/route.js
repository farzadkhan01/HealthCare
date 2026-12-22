import apiHandler from "@/app/libs/apiHandler";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { getCurrentUser } from "@/app/libs/auth";

export const GET = apiHandler(async (req) => {
  const user = await getCurrentUser(req);

  if (!user) {
    return errorResponse("You are not authenticated.", 401);
  }

  return successResponse({
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  });
});
