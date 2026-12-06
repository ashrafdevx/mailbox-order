import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE_NAME = "mailbox_session";

export type AuthRole = "CUSTOMER" | "ADMIN";

export type AuthSession = {
  sub: string;
  role: AuthRole;
};

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return new TextEncoder().encode(secret);
}

export async function signAuthToken(session: AuthSession): Promise<string> {
  return new SignJWT({ role: session.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.sub)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(getJwtSecret());
}

export async function verifyAuthToken(token: string): Promise<AuthSession> {
  const { payload } = await jwtVerify(token, getJwtSecret(), {
    algorithms: ["HS256"],
  });

  if (
    typeof payload.sub !== "string" ||
    (payload.role !== "ADMIN" && payload.role !== "CUSTOMER")
  ) {
    throw new Error("Invalid session token");
  }

  return { sub: payload.sub, role: payload.role };
}