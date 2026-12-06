import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifyAuthToken,
} from "@/lib/auth/jwt";

function apiError(code: "UNAUTHORIZED" | "FORBIDDEN", message: string, status: number) {
  return NextResponse.json(
    { error: { code, message, details: {} } },
    { status },
  );
}

export async function middleware(request: NextRequest) {
  const isAdminApi = request.nextUrl.pathname.startsWith("/api/admin");
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return isAdminApi
      ? apiError("UNAUTHORIZED", "Authentication required", 401)
      : NextResponse.redirect(new URL("/login", request.url));
  }

  let session;
  try {
    session = await verifyAuthToken(token);
  } catch {
    return isAdminApi
      ? apiError("UNAUTHORIZED", "Authentication required", 401)
      : NextResponse.redirect(new URL("/login", request.url));
  }

  if (session.role !== "ADMIN") {
    return isAdminApi
      ? apiError("FORBIDDEN", "You do not have permission to access this resource", 403)
      : new NextResponse("Forbidden", { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};