import { randomBytes, createHash } from "crypto";
import "../models/User";
import Session from "../models/Session";

// Session lifetime: 7 days
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;
const TOKEN_REGEX = /^[a-f0-9]{64}$/;

// Generate a secure random session token
const generateSessionToken = () => {
  return randomBytes(32).toString("hex");
};

// Convert the original token into a SHA-256 hash
const hashSessionToken = (token) => {
  return createHash("sha256").update(token).digest("hex");
};

// Create a new session
export const createSession = async (userId) => {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION);

  await Session.create({
    user: userId,
    tokenHash,
    expiresAt,
  });

  // Return the original token only once
  return {
    token,
    expiresAt,
  };
};

// Validate an existing session
export const validateSession = async (token) => {
  // Reject invalid token formats
  if (typeof token !== "string" || !TOKEN_REGEX.test(token)) {
    return null;
  }

  const tokenHash = hashSessionToken(token);
  const session = await Session.findOne({ tokenHash })
    .populate({
      path: "user",
      select: "name email phone role",
    })
    .lean();

  if (!session) {
    return null;
  }

  // Reject expired sessions or sessions whose user no longer exists
  if (!session.user || session.expiresAt <= new Date()) {
    await Session.deleteOne({ _id: session._id });
    return null;
  }

  return {
    sessionId: session._id,
    user: session.user,
    expiresAt: session.expiresAt,
  };
};

// Delete a session using its original token
export const deleteSession = async (token) => {
  if (typeof token !== "string" || !TOKEN_REGEX.test(token)) {
    return;
  }

  const tokenHash = hashSessionToken(token);
  await Session.deleteOne({ tokenHash });
};
