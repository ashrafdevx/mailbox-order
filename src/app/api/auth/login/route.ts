import { NextResponse, type NextRequest } from "next/server";
import { withApi } from "@/lib/api-handler";
import { SESSION_COOKIE_NAME } from "@/lib/auth/jwt";
import { loginSchema } from "@/lib/validation/auth.schema";
import { authService } from "@/services/auth.service";

export const POST = withApi(async (request: NextRequest) => {
  const input = loginSchema.parse(await request.json());
  const result = await authService.login(input.email, input.password);
  const response = NextResponse.json({ role: result.role });

  response.cookies.set(SESSION_COOKIE_NAME, result.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 8 * 60 * 60,
  });

  return response;
});