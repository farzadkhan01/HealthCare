import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Service from "@/app/models/Service";

export const GET = apiHandler(async (req, { params }) => {
  const { id } = await params;

  const service = await Service.findById(id);

  if (!service) {
    return NextResponse.json(
      { message: "Service not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    service,
  });
});

export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;
  const { name, category, isActive } = await req.json();

  const updateData = {};

  if (name !== undefined) updateData.name = name;
  if (category !== undefined) updateData.category = category;
  if (isActive !== undefined) updateData.isActive = isActive;

  const service = await Service.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });

  if (!service) {
    return NextResponse.json(
      { message: "Service not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    service,
  });
});

export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const service = await Service.findByIdAndDelete(id);

  if (!service) {
    return NextResponse.json(
      { message: "Service not found." },
      { status: 404 },
    );
  }
  return NextResponse.json({
    status: "success",
  });
});
