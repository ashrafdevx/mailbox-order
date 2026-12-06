import type { PrismaClient, User } from "@prisma/client";
import { prisma } from "@/repositories/db";

export type AuthUser = Pick<User, "id" | "email" | "password" | "role">;

export type UserRepository = {
  findByEmail(email: string): Promise<AuthUser | null>;
};

export function createUserRepository(client: PrismaClient): UserRepository {
  return {
    findByEmail(email) {
      return client.user.findUnique({
        where: { email },
        select: { id: true, email: true, password: true, role: true },
      });
    },
  };
}

export const userRepository = createUserRepository(prisma);