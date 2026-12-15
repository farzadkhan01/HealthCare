import apiHandler from "@/app/libs/apiHandler";
import { successResponse } from "@/app/libs/apiResponse";
import User from "@/app/models/User";

export const GET = apiHandler(async () => {
  const users = await User.find({}).select("-password").lean();

  return successResponse({
    data: { users },
  });
});
