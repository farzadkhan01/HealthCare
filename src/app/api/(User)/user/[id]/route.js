import User from "@/app/models/User";
import { NextResponse } from "next/server";
import apiHandler from "@/app/libs/apiHandler";
import { isValidObjectId } from "@/app/libs/validators";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { pickAllowedFields } from "@/app/libs/validators";

export const GET = apiHandler(async (req, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid user ID.", 400);
  }

  const user = await User.findById(id).select("-password").lean();

  if (!user) {
    return errorResponse("user not found.", 404);
  }

  return successResponse({ user });
});

export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid user ID.", 400);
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
    return errorResponse("User not found.", 400);
  }

  return successResponse({ updatedUser });
});

// export const DELETE = apiHandler(async (req, { params }) => {
//   const { id } = await params;

//   const deletedUser = await User.findByIdAndDelete({ _id: id });

//   if (!deletedUser)
//     return NextResponse.json({ message: "User not found." }, { status: 404 });

//   return NextResponse.json(
//     {
//       status: "success",
//     },
//     { status: 200 },
//   );
// });

export const DELETE = apiHandler(async (req, { params }) => {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return errorResponse("Invalid user ID.", 400);
  }

  const deletedUser = await User.findByIdAndDelete(id);

  if (!deletedUser) {
    return errorResponse("User not found.", 404);
  }

  return successResponse({
    message: "User deleted successfully.",
  });
});
