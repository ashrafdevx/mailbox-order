import { AppError } from "@/lib/errors";
import { getSession } from "@/lib/auth/session";
import type { AuthRole, AuthSession } from "@/lib/auth/jwt";

export async function requireAuth(): Promise<AuthSession> {
  const session = await getSession();
  if (!session) {
    throw new AppError("UNAUTHORIZED", "Authentication required");
  }

  return session;
}

export async function requireRole(role: AuthRole): Promise<AuthSession> {
  const session = await requireAuth();
  if (session.role !== role) {
    throw new AppError("FORBIDDEN", "You do not have permission to access this resource");
  }

  return session;
}