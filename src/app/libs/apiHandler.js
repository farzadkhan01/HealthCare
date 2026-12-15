import { NextResponse } from "next/server";
import dbConnect from "./dbConnect";

const apiHandler = (handler) => {
  return async (req, context) => {
    try {
      await dbConnect();

      return await handler(req, context);
    } catch (error) {
      console.error("API Error:", error);

      let status = error.statusCode || 500;
      let message = error.message || "Internal server error.";

      // MongoDB duplicate key error
      if (error.code === 11000) {
        status = 409;
        message = "This record already exists.";
      }

      // Mongoose validation error
      else if (error.name === "ValidationError") {
        status = 400;
      }

      // Invalid MongoDB ObjectId
      else if (error.name === "CastError") {
        status = 400;
        message = "Invalid ID provided.";
      }

      // Unexpected server errors
      if (status >= 500) {
        message = "Internal server error.";
      }

      return NextResponse.json({ status: "error", message }, { status });
    }
  };
};

export default apiHandler;
