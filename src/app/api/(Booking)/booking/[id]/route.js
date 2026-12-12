import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Booking from "@/app/models/Booking";

export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const booking = await Booking.findById(id).populate([
    { path: "patient", select: "name email" },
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

  if (!booking) {
    return NextResponse.json(
      { message: "Booking not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    booking,
  });
});

export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;

  const { bookingDate, address, status } = await req.json();

  const updateData = {};

  if (bookingDate !== undefined) updateData.bookingDate = bookingDate;
  if (address !== undefined) updateData.address = address;
  if (status !== undefined) updateData.status = status;

  const booking = await Booking.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  }).populate([
    { path: "patient", select: "name email" },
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

  if (!booking) {
    return NextResponse.json(
      { message: "Booking not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    booking,
  });
});

export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const booking = await Booking.findByIdAndDelete(id);

  if (!booking) {
    return NextResponse.json(
      { message: "Booking not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    message: "Booking deleted successfully.",
  });
});
