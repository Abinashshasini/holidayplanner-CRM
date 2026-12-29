import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { db } from "../../db";
import { sessions, users } from "../../db/schema";
import { AppError } from "../../shared/errors";
import { hashPassword, verifyPassword } from "../../shared/password";
import type { ChangePasswordInput, LoginInput } from "./auth.validation";

export const SESSION_DAYS = 7;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// Used when the email does not exist, so both cases take the same time
const dummyHash = hashPassword(randomBytes(16).toString("hex"));

// The safe user fields. Never add passwordHash here.
const sessionUserColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  phone: users.phone,
  role: users.role,
  avatarUrl: users.avatarUrl,
};

export async function login(input: LoginInput) {
  const [user] = await db.select().from(users).where(eq(users.email, input.email));
  const passwordIsCorrect = await verifyPassword(
    user?.passwordHash ?? (await dummyHash),
    input.password,
  );

  // One message for every case, so nobody can find out which emails exist
  if (!user || !passwordIsCorrect || !user.isActive) {
    throw new AppError(401, "LOGIN_FAILED", "Email or password is wrong");
  }

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await db.delete(sessions).where(lt(sessions.expiresAt, new Date())); // clean up old ones
  await db.insert(sessions).values({ tokenHash: hashToken(token), userId: user.id, expiresAt });

  return token;
}

export async function getSessionUser(token: string) {
  const [user] = await db
    .select(sessionUserColumns)
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(
        eq(sessions.tokenHash, hashToken(token)),
        gt(sessions.expiresAt, new Date()),
        eq(users.isActive, true),
      ),
    );
  return user;
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;

export async function logout(token: string) {
  await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
}

export async function changePassword(userId: string, input: ChangePasswordInput) {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user || !(await verifyPassword(user.passwordHash, input.currentPassword))) {
    throw new AppError(400, "WRONG_PASSWORD", "Current password is wrong");
  }

  const passwordHash = await hashPassword(input.newPassword);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash }).where(eq(users.id, userId));
    await tx.delete(sessions).where(eq(sessions.userId, userId)); // log out everywhere
  });
}
