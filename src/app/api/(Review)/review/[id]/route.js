import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
import User from "@/app/models/User";
import Professional from "@/app/models/Professional";
import Booking from "@/app/models/Booking";
import Service from "@/app/models/Service";
import Review from "@/app/models/Review";

const populateReview = (query) =>
  query.populate([
    { path: "patient", select: "name email" },
    {
      path: "professional",
      select: "qualification experience user services",
      populate: [
        { path: "user", select: "name email" },
        { path: "services", select: "name category" },
      ],
    },
    { path: "booking" },
  ]);

export const GET = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const review = await populateReview(Review.findById(id));

  if (!review) {
    return NextResponse.json(
      { status: "fail", message: "Review not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    review,
  });
});

export const PATCH = apiHandler(async (req, { params }) => {
  const { id } = await params;
  const { rating, comment } = await req.json();

  const updateData = {};

  if (rating !== undefined) updateData.rating = rating;
  if (comment !== undefined) updateData.comment = comment;

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json(
      { message: "Please provide rating or comment to update." },
      { status: 400 },
    );
  }

  const review = await Review.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });

  if (!review) {
    return NextResponse.json({ message: "Review not found." }, { status: 404 });
  }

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

  return NextResponse.json({ status: "success", review });
});

export const DELETE = apiHandler(async (_, { params }) => {
  const { id } = await params;

  const review = await Review.findByIdAndDelete(id);

  if (!review) {
    return NextResponse.json(
      { status: "fail", message: "Review not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    status: "success",
    message: "Review deleted successfully.",
  });
});
