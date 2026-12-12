import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Laboratory from "@/app/models/Laboratory";

async function populateValues(query) {
  return query.populate({
    path: "user",
    select: "name email",
  });
}

// GET single laboratory
export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const laboratory = await populateValues(Laboratory.findById(id));

  if (!laboratory) {
    return NextResponse.json(
      { message: "Laboratory not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    laboratory,
  });
});

// UPDATE laboratory
export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;
  const { name, address } = await req.json();

  const updateData = {};

  if (name !== undefined) updateData.name = name;
  if (address !== undefined) updateData.address = address;

  const laboratory = await populateValues(
    Laboratory.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }),
  );

  if (!laboratory) {
    return NextResponse.json(
      { message: "Laboratory not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    laboratory,
  });
});

// DELETE laboratory
export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const laboratory = await Laboratory.findByIdAndDelete(id);

  if (!laboratory) {
    return NextResponse.json(
      { message: "Laboratory not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    message: "Laboratory deleted successfully.",
  });
});
