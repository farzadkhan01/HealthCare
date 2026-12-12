import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Booking from "@/app/models/Booking";

export const GET = apiHandler(async () => {
  const booking = await Booking.find({}).populate([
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

  if (booking.length === 0)
    return NextResponse.json({
      status: "success",
      message: "Booking not found!",
    });

  return NextResponse.json({
    status: "success",
    booking,
  });
});
