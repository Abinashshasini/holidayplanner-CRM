import { eq } from "drizzle-orm";
import { db } from "../../db";
import { sessions, users } from "../../db/schema";
import { AppError, NotFoundError } from "../../shared/errors";
import { hashPassword } from "../../shared/password";
import type { SessionUser } from "../auth/auth.service";
import type { CreateUserInput, ResetPasswordInput, UpdateUserInput } from "./users.validation";

// Every query returns only these. Never add passwordHash here.
const userColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  phone: users.phone,
  role: users.role,
  avatarUrl: users.avatarUrl,
  address: users.address,
  isActive: users.isActive,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

export async function listUsers() {
  return db.select(userColumns).from(users).orderBy(users.name, users.id);
}

export async function getUser(id: string) {
  const [user] = await db.select(userColumns).from(users).where(eq(users.id, id));
  if (!user) throw new NotFoundError("User");
  return user;
}

export async function createUser(input: CreateUserInput) {
  const { password, ...details } = input;
  const passwordHash = await hashPassword(password);
  const [user] = await db
    .insert(users)
    .values({ ...details, passwordHash })
    .returning(userColumns);
  return user;
}

// An admin cannot remove their own access, so there is always at least one admin
function blockRiskySelfChange(input: UpdateUserInput, currentUser: SessionUser) {
  const changesRole = input.role !== undefined && input.role !== currentUser.role;
  if (changesRole || input.isActive === false) {
    throw new AppError(403, "NOT_ALLOWED", "You cannot change your own role or switch yourself off");
  }
}

export async function updateUser(id: string, input: UpdateUserInput, currentUser: SessionUser) {
  // Postgres ignores capital letters in a uuid, so this check must ignore them too
  if (id.toLowerCase() === currentUser.id) blockRiskySelfChange(input, currentUser);

  return db.transaction(async (tx) => {
    const [user] = await tx.update(users).set(input).where(eq(users.id, id)).returning(userColumns);
    if (!user) throw new NotFoundError("User");
    if (!user.isActive) await tx.delete(sessions).where(eq(sessions.userId, id));
    return user;
  });
}

export async function resetPassword(id: string, input: ResetPasswordInput) {
  const passwordHash = await hashPassword(input.newPassword);
  await db.transaction(async (tx) => {
    const [user] = await tx
      .update(users)
      .set({ passwordHash })
      .where(eq(users.id, id))
      .returning({ id: users.id });
    if (!user) throw new NotFoundError("User");
    await tx.delete(sessions).where(eq(sessions.userId, id)); // log out everywhere
  });
}

// No deleteUser: enquiries point to users, so they are turned off with isActive
