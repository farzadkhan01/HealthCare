import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Hospital from "@/app/models/Hospital";

export const GET = apiHandler(async () => {
  const hospitals = await Hospital.find({}).populate({
    path: "user",
    select: "name email",
  });

  return NextResponse.json({
    status: "success",
    results: hospitals.length,
    hospitals,
  });
});
