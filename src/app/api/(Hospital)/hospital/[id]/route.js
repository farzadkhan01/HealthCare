import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Hospital from "@/app/models/Hospital";

async function populateValues(model) {
  return model.populate([{ path: "user", select: "name email" }]);
}

export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const hospital = await Hospital.findById(id);
  await populateValues(hospital);

  return NextResponse.json({
    status: "success",
    hospital,
  });
});

export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;
  const body = await req.json();

  const hospital = await Hospital.findByIdAndUpdate(id, body, {
    new: true,
    runValidators: true,
  });
  await populateValues(hospital);

  return NextResponse.json({
    status: "success",
    hospital,
  });
});

export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  await Hospital.findByIdAndDelete(id);

  return NextResponse.json({
    status: "success",
  });
});
