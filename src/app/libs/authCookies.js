export const SESSION_COOKIE_NAME = "session";

const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
};

// Set the session cookie
export const setSessionCookie = (response, token, expiresAt) => {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    ...cookieOptions,
    expires: expiresAt,
  });

  return response;
};

// Read the session cookie
export const getSessionCookie = (request) => {
  return request.cookies.get(SESSION_COOKIE_NAME)?.value || null;
};

// Clear the session cookie
export const clearSessionCookie = (response) => {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    ...cookieOptions,
    expiresAt: new Date(0),
    maxAge: 0,
  });

  return response;
};
