import User from "@/app/models/User";
import apiHandler from "@/app/libs/apiHandler";
import { isValidObjectId, pickAllowedFields } from "@/app/libs/validators";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { getCurrentUser } from "@/app/libs/auth";

const isOwnerOrAdmin = (currentUser, targetId) =>
  currentUser._id.toString() === targetId || currentUser.role === "admin";

export const GET = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid user ID.", 400);
  }

  if (!isOwnerOrAdmin(currentUser, id)) {
    return errorResponse("You are not authorized.", 403);
  }

  const user = await User.findById(id).select("-password").lean();

  if (!user) {
    return errorResponse("User not found.", 404);
  }

  return successResponse({ user });
});

export const PATCH = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid user ID.", 400);
  }

  if (!isOwnerOrAdmin(currentUser, id)) {
    return errorResponse("You are not authorized.", 403);
  }

  const body = await req.json();
  const updateData = pickAllowedFields(body, ["name", "email", "phone"]);

  if (Object.keys(updateData).length === 0) {
    return errorResponse("No valid fields provided for update", 400);
  }

  const updatedUser = await User.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  }).select("-password");

  if (!updatedUser) {
    return errorResponse("User not found.", 404);
  }

  return successResponse({ updatedUser });
});

export const DELETE = apiHandler(async (req, { params }) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid user ID.", 400);
  }

  if (!isOwnerOrAdmin(currentUser, id)) {
    return errorResponse("You are not authorized.", 403);
  }

  const deletedUser = await User.findByIdAndDelete(id);

  if (!deletedUser) {
    return errorResponse("User not found.", 404);
  }

  return successResponse({
    message: "User deleted successfully.",
  });
});
