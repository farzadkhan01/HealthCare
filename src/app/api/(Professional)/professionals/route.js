import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Professional from "@/app/models/Professional";

export const GET = apiHandler(async (req) => {
  const professional = await Professional.find({})
    .populate({ path: "user", select: "name email" })
    .populate({ path: "services", select: "name category" });

  return NextResponse.json({
    status: "success",
    results: professional.length,
    professionals: professional,
  });
});
