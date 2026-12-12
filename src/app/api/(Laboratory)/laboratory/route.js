import { NextResponse } from "next/server";
import apiHandler from "@/app/libs/apiHandler";
import Laboratory from "@/app/models/Laboratory";

export const POST = apiHandler(async (req) => {
  const { user, name, address } = await req.json();

  if (!user || !name || !address) {
    return NextResponse.json(
      { message: "Please provide all required fields." },
      { status: 400 },
    );
  }

  const laboratory = await Laboratory.create({
    user,
    name,
    address,
  });
  await laboratory.populate([{ path: "user", select: "name email" }]);

  return NextResponse.json({
    status: "success",
    laboratory,
  });
});
