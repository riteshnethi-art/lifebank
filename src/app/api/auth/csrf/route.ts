import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { apiRoute } from "@/lib/http";

export const GET = apiRoute(async (_request: NextRequest) => {
  const token = randomBytes(32).toString("hex");
  const response = NextResponse.json({ data: { token } });
  response.cookies.set("lifebank_csrf", token, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
  return response;
});
