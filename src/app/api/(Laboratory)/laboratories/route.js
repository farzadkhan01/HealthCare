import { NextResponse } from "next/server";
import apiHandler from "@/app/libs/apiHandler";
import Laboratory from "@/app/models/Laboratory";

export const GET = apiHandler(async () => {
  const laboratories = await Laboratory.find({}).populate([
    { path: "user", select: "name email" },
  ]);

  return NextResponse.json({
    status: "success",
    results: laboratories.length,
    laboratories,
  });
});
