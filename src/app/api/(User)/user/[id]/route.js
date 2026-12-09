import User from "@/app/models/User";
import { NextResponse } from "next/server";
import apiHandler from "@/app/libs/apiHandler";

export const GET = apiHandler(async (req, { params }) => {
  const { id } = await params;
  const user = await User.findById(id);

  if (!user)
    return NextResponse.json({ message: "User not found." }, { status: 404 });

  return NextResponse.json({
    status: "success",
    user,
  });
});

export const PATCH = apiHandler(async (req, { params }) => {
  const body = await req.json();
  const { id } = await params;

  const updatedUser = await User.findByIdAndUpdate({ _id: id }, body, {
    new: true,
    runValidators: true,
  });

  if (!updatedUser)
    return NextResponse.json({ message: "User not found." }, { status: 404 });

  return NextResponse.json({
    status: "success",
    updatedUser,
  });
});

export const DELETE = apiHandler(async (req, { params }) => {
  const { id } = await params;

  const deletedUser = await User.findByIdAndDelete({ _id: id });

  if (!deletedUser)
    return NextResponse.json({ message: "User not found." }, { status: 404 });

  return NextResponse.json(
    {
      status: "success",
    },
    { status: 200 },
  );
});
