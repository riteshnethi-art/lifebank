import { NextRequest, NextResponse } from "next/server";

/** Handles credentialed CORS preflight without weakening the allow-list. */
export function middleware(request: NextRequest) {
  if (request.method !== "OPTIONS") return NextResponse.next();
  const origin = request.headers.get("origin");
  const allowed = !!origin && (origin === request.nextUrl.origin || origin === process.env.APP_ORIGIN);
  if (!allowed) return new NextResponse(null, { status: 403 });
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-CSRF-Token",
      "Access-Control-Max-Age": "600",
      Vary: "Origin",
    },
  });
}

export const config = { matcher: "/api/:path*" };
