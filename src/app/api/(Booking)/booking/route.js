import { NextResponse } from "next/server";
import apiHandler from "@/app/libs/apiHandler";
import Booking from "@/app/models/Booking";

export const POST = apiHandler(async (req) => {
  const {
    patient,
    professional,
    hospital,
    laboratory,
    service,
    bookingDate,
    address,
  } = await req.json();

  const booking = await Booking.create({
    patient,
    professional,
    hospital,
    laboratory,
    service,
    bookingDate,
    address,
  });

  await booking.populate([
    { path: "patient", select: "name email" },
    {
      path: "professional",
      select: "qualification experience verificationStatus",
      populate: {
        path: "user",
        select: "name email",
      },
    },
    { path: "hospital", select: "name address" },
    { path: "laboratory", select: "name address" },
    { path: "service", select: "name category" },
  ]);

  return NextResponse.json(
    {
      status: "success",
      booking,
    },
    { status: 201 },
  );
});
