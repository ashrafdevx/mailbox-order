import { NextResponse, type NextRequest } from "next/server";
import { withApi } from "@/lib/api-handler";
import { SESSION_COOKIE_NAME } from "@/lib/auth/jwt";

export const POST = withApi(async (_request: NextRequest) => {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
});