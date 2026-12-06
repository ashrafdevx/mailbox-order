import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, verifyAuthToken } from "@/lib/auth/jwt";
import type { AuthSession } from "@/lib/auth/jwt";

export async function getSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  try {
    return await verifyAuthToken(token);
  } catch {
    return null;
  }
}