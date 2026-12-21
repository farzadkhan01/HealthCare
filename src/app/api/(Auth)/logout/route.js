import apiHandler from "@/app/libs/apiHandler";
import { successResponse } from "@/app/libs/apiResponse";
import { getSessionCookie, clearSessionCookie } from "@/app/libs/authCookies";
import { deleteSession } from "@/app/libs/session";

export const POST = apiHandler(async (req) => {
  // Read session token
  const token = getSessionCookie(req);

  // Delete session from MongoDB if it exists
  if (token) {
    await deleteSession(token);
  }

  // Create logout response
  const response = successResponse({
    message: "Logout successful.",
  });

  // clear browser cookie
  clearSessionCookie(response);

  return response;
});
