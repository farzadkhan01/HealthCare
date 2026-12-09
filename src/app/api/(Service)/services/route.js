import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Service from "@/app/models/Service";

export const GET = apiHandler(async (req) => {
  const services = await Service.find({});
  if (services.length === 0)
    return NextResponse.json({
      message: "Services not found!",
    });

  return NextResponse.json({
    status: "success",
    services,
  });
});
