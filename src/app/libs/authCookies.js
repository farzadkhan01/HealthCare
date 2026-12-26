export const SESSION_COOKIE_NAME = "session";

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
});

// Set the session cookie
export const setSessionCookie = (response, token, expiresAt) => {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    ...getCookieOptions(),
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
    ...getCookieOptions(),
    expires: new Date(0),
    maxAge: 0,
  });

  return response;
};
