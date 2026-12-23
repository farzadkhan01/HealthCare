import apiHandler from "@/app/libs/apiHandler";
import { successResponse } from "@/app/libs/apiResponse";
import { getSessionCookie, clearSessionCookie } from "@/app/libs/authCookies";
import { deleteSession } from "@/app/libs/session";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

export const POST = apiHandler(async (req) => {
  const limited = enforceModelRateLimit(req, "auth");
  if (limited) return limited;

  const token = getSessionCookie(req);

  if (token) {
    await deleteSession(token);
  }

  const response = successResponse({
    message: "Logout successful.",
  });

  clearSessionCookie(response);

  return response;
});
