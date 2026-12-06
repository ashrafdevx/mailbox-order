import { compare } from "bcryptjs";
import { AppError } from "@/lib/errors";
import { signAuthToken } from "@/lib/auth/jwt";
import { userRepository } from "@/repositories/user.repository";
import type { UserRepository } from "@/repositories/user.repository";

const INVALID_CREDENTIALS_MESSAGE = "Invalid email or password";

export function createAuthService(users: UserRepository) {
  return {
    async login(email: string, password: string) {
      const user = await users.findByEmail(email);
      if (!user || !(await compare(password, user.password))) {
        throw new AppError("UNAUTHORIZED", INVALID_CREDENTIALS_MESSAGE);
      }

      const token = await signAuthToken({ sub: user.id, role: user.role });
      return { role: user.role, token };
    },
  };
}

export const authService = createAuthService(userRepository);