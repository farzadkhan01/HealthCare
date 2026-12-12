import User from "@/app/models/User";
import { NextResponse } from "next/server";
import apiHandler from "@/app/libs/apiHandler";

export const GET = apiHandler(async (req) => {
  const users = await User.find({});

  return NextResponse.json({
    status: "success",
    data: {
      users,
    },
  });
});
