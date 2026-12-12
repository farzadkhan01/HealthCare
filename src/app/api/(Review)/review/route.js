import { NextResponse } from "next/server";
import apiHandler from "@/app/libs/apiHandler";
import Review from "@/app/models/Review";

export const POST = apiHandler(async (req) => {
  const body = await req.json();

  const review = await Review.create(body);

  await review.populate([
    { path: "patient", select: "name email" },
    {
      path: "professional",
      select: "qualification experience",
      populate: [
        { path: "user", select: "name, email" },
        { path: "services", select: "name category" },
      ],
    },
  ]);

  return NextResponse.json({
    status: "success",
    review,
  });
});
