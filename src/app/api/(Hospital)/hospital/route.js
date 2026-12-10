import { NextResponse } from "next/server";
import apiHandler from "@/app/libs/apiHandler";
import Hospital from "@/app/models/Hospital";

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  const hospital = await Hospital.create(body);
  await hospital.populate([{ path: "user", select: "name email" }]);

  return NextResponse.json({
    status: "success",
    hospital,
  });
});
