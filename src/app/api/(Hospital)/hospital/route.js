import { NextResponse } from "next/server";
import apiHandler from "@/app/libs/apiHandler";
import Hospital from "@/app/models/Hospital";

export const POST = apiHandler(async (req) => {
  const { user, name, address } = await req.json();

  if (!user || !name || !address) {
    return NextResponse.json(
      { message: "Please provide all required fields." },
      { status: 400 },
    );
  }

  const hospital = await Hospital.create({
    user,
    name,
    address,
  });

  await hospital.populate({
    path: "user",
    select: "name email",
  });

  return NextResponse.json(
    {
      status: "success",
      hospital,
    },
    { status: 201 },
  );
});
