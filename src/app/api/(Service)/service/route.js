import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Service from "@/app/models/Service";

export const POST = apiHandler(async (req) => {
  const { name, category, isActive } = await req.json();

  if (!name || !category) {
    return NextResponse.json(
      { message: "Name and category are required." },
      { status: 400 },
    );
  }

  const service = await Service.create({
    name,
    category,
    ...(isActive !== undefined && { isActive }),
  });

  return NextResponse.json({
    status: "success",
    service,
  });
});
