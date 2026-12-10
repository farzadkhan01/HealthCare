import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Laboratory from "@/app/models/Laboratory";

async function populateValues(model) {
  return model.populate([{ path: "user", select: "name email" }]);
}

export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const laboratory = await Laboratory.findById(id);
  await populateValues(laboratory);

  return NextResponse.json({
    status: "success",
    laboratory,
  });
});

export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;
  const body = await req.json();

  const laboratory = await Laboratory.findByIdAndUpdate(id, body, {
    new: true,
    runValidators: true,
  });
  await populateValues(laboratory);

  return NextResponse.json({
    status: "success",
    laboratory,
  });
});

export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  await Laboratory.findByIdAndDelete(id);

  return NextResponse.json({
    status: "success",
  });
});
