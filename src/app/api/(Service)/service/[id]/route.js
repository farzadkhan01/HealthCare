import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Service from "@/app/models/Service";

export const GET = apiHandler(async (req, { params }) => {
  const { id } = await params;

  const service = await Service.findById(id);

  return NextResponse.json({
    status: "success",
    service,
  });
});

export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;
  const body = await req.json();

  const service = await Service.findByIdAndUpdate(id, body, {
    new: true,
    runValidators: true,
  });

  return NextResponse.json({
    status: "success",
    service,
  });
});

export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  await Service.findByIdAndDelete(id);

  return NextResponse.json({
    status: "success",
  });
});
