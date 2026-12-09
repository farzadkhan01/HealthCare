import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Professional from "@/app/models/Professional";

async function populateValues(model) {
  return model.populate([
    { path: "user", select: "name email" },
    { path: "services", select: "name category" },
  ]);
}

export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const professional = await Professional.findById(id);
  await populateValues(professional);

  return NextResponse.json({
    status: "success",
    professional,
  });
});

export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;
  const body = await req.json();

  const professionals = await Professional.findByIdAndUpdate(id, body, {
    new: true,
    runValidators: true,
  });
  await populateValues(professionals);

  return NextResponse.json({
    status: "success",
    professionals,
  });
});

export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  await Professional.findByIdAndDelete(id);

  return NextResponse.json({
    status: "success",
  });
});
