import apiHandler from "@/app/libs/apiHandler";
import { NextResponse } from "next/server";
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

export const GET = apiHandler(async (req) => {
  const review = await populateReview(Review.find({}));
  if (review.length === 0)
    return NextResponse.json({
      message: "Reviews not found!",
    });

  return NextResponse.json({
    status: "success",
    review,
  });
});
