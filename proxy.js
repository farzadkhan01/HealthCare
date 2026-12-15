import { NextResponse } from "next/server";

export function proxy(req) {
  if (process.env.NODE_ENV === "development") {
    console.log(req.method, req.nextUrl.pathname);
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/api/:path*",
};
