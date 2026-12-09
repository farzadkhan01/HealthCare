import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Professional from "@/app/models/Professional";

export const GET = apiHandler(async (req) => {
  const professional = await Professional.find({});
  if (professional.length === 0)
    return NextResponse.json({
      status: "success",
      message: "Professionals not found!",
    });

  return NextResponse.json({
    status: "success",
    professional,
  });
});
