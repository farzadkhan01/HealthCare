import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";

export const GET = apiHandler(async (req) => {
  return NextResponse.json({
    status: "success",
    message: "Route is working perfectly fine",
  });
});
