import { NextResponse } from "next/server";
import apiHandler from "@/app/libs/apiHandler";
import Professional from "@/app/models/Professional";

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  const professional = await Professional.create(body);
  await professional.populate([
    { path: "user", select: "name email" },
    { path: "services", select: "name category" },
  ]);

  return NextResponse.json({
    status: "success",
    professional,
  });
});
