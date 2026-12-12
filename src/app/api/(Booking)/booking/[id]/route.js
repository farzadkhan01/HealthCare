import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Booking from "@/app/models/Booking";

async function populateValues(model) {
  return model.populate([
    [
      {
        path: "patient",
        populate: {
          path: "user",
          select: "name email",
        },
      },
      {
        path: "professional",
        populate: {
          path: "user",
          select: "name email",
        },
      },
      { path: "hospital", select: "name address" },
      { path: "laboratory", select: "name address" },
      { path: "service", select: "name category" },
    ],
  ]);
}

export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const booking = await Booking.findById(id).populate([
    {
      path: "patient",
      populate: {
        path: "user",
        select: "name email",
      },
    },
    {
      path: "professional",
      populate: {
        path: "user",
        select: "name email",
      },
    },
    { path: "hospital", select: "name address" },
    { path: "laboratory", select: "name address" },
    { path: "service", select: "name category" },
  ]);

  return NextResponse.json({
    status: "success",
    booking,
  });
});

export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;
  const body = await req.json();

  const booking = await Booking.findByIdAndUpdate(id, body, {
    new: true,
    runValidators: true,
  }).populate([
    {
      path: "patient",
      populate: {
        path: "user",
        select: "name email",
      },
    },
    {
      path: "professional",
      populate: {
        path: "user",
        select: "name email",
      },
    },
    { path: "hospital", select: "name address" },
    { path: "laboratory", select: "name address" },
    { path: "service", select: "name category" },
  ]);

  return NextResponse.json({
    status: "success",
    booking,
  });
});

export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  await Booking.findByIdAndDelete(id);

  return NextResponse.json({
    status: "success",
  });
});
