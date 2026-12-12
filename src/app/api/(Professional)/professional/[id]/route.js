import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Professional from "@/app/models/Professional";

async function populateValues(query) {
  return query
    .populate({ path: "user", select: "name email" })
    .populate({ path: "services", select: "name category" });
}

// GET single professional
export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const professional = await populateValues(Professional.findById(id));

  if (!professional) {
    return NextResponse.json(
      { message: "Professional not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    professional,
  });
});

// UPDATE professional
export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;
  const { qualification, experience, services } = await req.json();

  const updateData = {};

  if (qualification !== undefined) updateData.qualification = qualification;

  if (experience !== undefined) updateData.experience = experience;

  if (services !== undefined) updateData.services = services;

  const professional = await populateValues(
    Professional.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }),
  );

  if (!professional) {
    return NextResponse.json(
      { message: "Professional not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    professional,
  });
});

// DELETE professional
export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const professional = await Professional.findByIdAndDelete(id);

  if (!professional) {
    return NextResponse.json(
      { message: "Professional not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    message: "Professional deleted successfully.",
  });
});
