import { NextResponse } from "next/server";
import apiHandler from "@/app/libs/apiHandler";
import Laboratory from "@/app/models/Laboratory";

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  const laboratory = await Laboratory.create(body);
  await laboratory.populate([{ path: "user", select: "name email" }]);

  return NextResponse.json({
    status: "success",
    laboratory,
  });
});
