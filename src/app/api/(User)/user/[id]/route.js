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
  const { name, email, phone } = await req.json();

  const updateData = {
    name,
    email,
    phone,
  };

  Object.keys(updateData).forEach((key) => {
    if (Object[key] === undefined) {
      delete updateData[key];
    }
  });

  const { id } = await params;

  const updatedUser = await User.findByIdAndUpdate({ _id: id }, updateData, {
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
