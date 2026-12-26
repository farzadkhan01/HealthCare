import apiHandler from "@/app/libs/apiHandler";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { getCurrentUser } from "@/app/libs/auth";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

export const GET = apiHandler(async (req) => {
  const limited = enforceModelRateLimit(req, "users");
  if (limited) return limited;

  const user = await getCurrentUser(req);

  if (!user) {
    return errorResponse("You are not authenticated.", 401);
  }

  const response = successResponse({
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  });

  response.headers.set("Cache-Control", "no-store");

  return response;
});
