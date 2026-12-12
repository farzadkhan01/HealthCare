import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Service from "@/app/models/Service";

export const GET = apiHandler(async (req) => {
  const services = await Service.find({});

  return NextResponse.json({
    status: "success",
    results: services.length,
    services,
  });
});
