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
    try {
      await deleteSession(token);
    } catch (err) {
      console.error("Failed to delete session during logout:", err);
    }
  }

  const response = successResponse({
    message: "Logout successful.",
  });

  response.headers.set("Cache-Control", "no-store");
  clearSessionCookie(response);

  return response;
});
