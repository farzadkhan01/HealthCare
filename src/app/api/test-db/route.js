import { NextResponse } from "next/server";
import dbConnect from "@/app/libs/dbConnect";

export async function GET() {
  try {
    await dbConnect();

    return NextResponse.json({
      status: "success",
      message: "MongoDB connected successfully!",
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        message: "Database conection failed!",
      },
      { status: 500 },
    );
  }
}
