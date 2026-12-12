import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Hospital from "@/app/models/Hospital";

async function populateValues(query) {
  return query.populate({
    path: "user",
    select: "name email",
  });
}

// GET single hospital
export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const hospital = await populateValues(Hospital.findById(id));

  if (!hospital) {
    return NextResponse.json(
      { message: "Hospital not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    hospital,
  });
});

// UPDATE hospital
export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;
  const { name, address } = await req.json();

  const updateData = {};

  if (name !== undefined) updateData.name = name;
  if (address !== undefined) updateData.address = address;

  const hospital = await populateValues(
    Hospital.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }),
  );

  if (!hospital) {
    return NextResponse.json(
      { message: "Hospital not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    hospital,
  });
});

// DELETE hospital
export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const hospital = await Hospital.findByIdAndDelete(id);

  if (!hospital) {
    return NextResponse.json(
      { message: "Hospital not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    message: "Hospital deleted successfully.",
  });
});
