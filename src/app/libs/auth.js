import { getSessionCookie } from "./authCookies";
import { validateSession } from "./session";
import { errorResponse } from "./apiResponse";

export const getCurrentUser = async (req) => {
  // Read session token from cookie
  const token = getSessionCookie(req);

  if (!token) {
    return null;
  }

  // Validate session
  const session = await validateSession(token);

  if (!session) {
    return null;
  }

  // Return authenticated User
  return session.user;
};
