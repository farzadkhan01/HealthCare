import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Hospital from "@/app/models/Hospital";

export const GET = apiHandler(async () => {
  const hospital = await Hospital.find({}).populate([
    { path: "user", select: "name email" },
  ]);

  if (hospital.length === 0)
    return NextResponse.json({
      status: "success",
      message: "Professionals not found!",
    });

  return NextResponse.json({
    status: "success",
    hospital,
  });
});
