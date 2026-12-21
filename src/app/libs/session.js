import { randomBytes, createHash } from "crypto";
import Session from "../models/Session";

// Session lifetime: 7 Days
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

// Geneerate a secure random session token
const generateSessionToken = () => {
  return randomBytes(32).toString("hex");
};

// Convert the original token into a SHA-256 hash
const hashSessionToken = (token) => {
  return createHash("sha256").update(token).digest("hex");
};

// create a new session
export const createSession = async (userId) => {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION);

  await Session.create({
    user: userId,
    tokenHash,
    expiresAt,
  });

  // Return the original token only once.
  return {
    token,
    expiresAt,
  };
};

// Validate an existing session
export const validateSession = async (token) => {
  // Reject invalid token formats
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
    return null;
  }

  const tokenHash = hashSessionToken(token);
  const session = await Session.findOne({ tokenHash }).populate({
    path: "user",
    select: "name email phone role",
  });

  if (!session) {
    return null;
  }

  // Reject expired sessions
  if (session.expiresAt <= new Date()) {
    await Session.deleteOne({ _id: session._id });
    return null;
  }

  // Reject Session whose user no longer exists
  if (!session.user) {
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
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
    return;
  }

  const tokenHash = hashSessionToken(token);
  await Session.deleteOne({ tokenHash });
};
