import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Service from "@/app/models/Service";

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  const service = await Service.create(body);

  return NextResponse.json({
    status: "success",
    service,
  });
});
