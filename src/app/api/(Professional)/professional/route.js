import { NextResponse } from "next/server";
import apiHandler from "@/app/libs/apiHandler";
import Professional from "@/app/models/Professional";

export const POST = apiHandler(async (req) => {
  const { user, qualification, experience, services } = await req.json();

  if (!user && !qualification && !experience && !services)
    return NextResponse.json(
      {
        message: "Please define all fields!",
      },
      { status: 400 },
    );

  const updateData = {
    user,
    qualification,
    experience,
    services,
  };

  const professional = await Professional.create(updateData);

  await professional.populate([
    { path: "user", select: "name email" },
    { path: "services", select: "name categzory" },
  ]);

  return NextResponse.json({
    status: "success",
    professional,
  });
});
