import apiHandler from "@/app/libs/apiHandler";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { getSessionCookie } from "@/app/libs/authCookies";
import { validateSession } from "@/app/libs/session";

export const GET = apiHandler(async (req) => {
  // Read Session token from request cookie
  const token = getSessionCookie(req);

  if (!token) {
    return errorResponse("You are not authenticated.", 400);
  }

  // validate session against mongoDB
  const session = await validateSession(token);

  if (!session) {
    return errorResponse("Invalid or expired session.", 401);
  }

  // Return authenticated user's information
  return successResponse({
    user: {
      id: session.user._id,
      name: session.user.name,
      email: session.user.email,
      phone: session.user.phone,
      role: session.user.role,
    },
  });
});
