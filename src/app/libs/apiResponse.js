import { NextResponse } from "next/server";

export const successResponse = (data, status = 200) => {
  return NextResponse.json(
    {
      status: "success",
      ...data,
    },
    { status },
  );
};

export const errorResponse = (message, status = 400) => {
  return NextResponse.json(
    {
      status: "error",
      message,
    },
    { status },
  );
};
