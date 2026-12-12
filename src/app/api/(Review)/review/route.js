import { NextResponse } from "next/server";
import Booking from "@/app/models/Booking";
import apiHandler from "@/app/libs/apiHandler";
import Review from "@/app/models/Review";

export const POST = apiHandler(async (req) => {
  const { patient, booking, rating, comment } = await req.json();

  const existingBooking = await Booking.findById(booking);

  if (!existingBooking) {
    return NextResponse.json(
      { message: "Booking not found." },
      { status: 404 },
    );
  }

  if (existingBooking.status !== "completed") {
    return NextResponse.json(
      { message: "Only completed bookings can be reviewed." },
      { status: 400 },
    );
  }

  if (existingBooking.patient.toString() !== patient) {
    return NextResponse.json(
      { message: "This booking does not belong to this patient." },
      { status: 403 },
    );
  }

  if (!existingBooking.professional) {
    return NextResponse.json(
      { message: "Only professional bookings can be reviewed." },
      { status: 400 },
    );
  }

  const review = await Review.create({
    patient,
    professional: existingBooking.professional,
    booking,
    rating,
    comment,
  });

  await review.populate([
    { path: "patient", select: "name email" },
    {
      path: "professional",
      select: "qualification experience",
      populate: [
        { path: "user", select: "name email" },
        { path: "services", select: "name category" },
      ],
    },
    { path: "booking" },
  ]);

  return NextResponse.json({ status: "success", review }, { status: 201 });
});
