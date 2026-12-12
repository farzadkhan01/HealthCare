import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import Booking from "@/app/models/Booking";

export const GET = apiHandler(async () => {
  const bookings = await Booking.find({}).populate([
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

  return NextResponse.json({
    status: "success",
    results: bookings.length,
    bookings,
  });
});
