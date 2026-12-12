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

export const GET = apiHandler(async () => {
  const reviews = await populateReview(Review.find({}));

  return NextResponse.json({
    status: "success",
    results: reviews.length,
    reviews,
  });
});
