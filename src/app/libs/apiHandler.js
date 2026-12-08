import dbConnect from "./dbConnect";
import { NextResponse } from "next/server";

const apiHandler = (handler) => {
  return async (req, context) => {
    try {
      await dbConnect();

      return await handler(req, context);
    } catch (err) {
      return NextResponse.json(
        {
          message: err.message || "Something went wrong. (/lib/apiHandler.js)",
        },
        { status: 500 },
      );
    }
  };
};
export default apiHandler;
