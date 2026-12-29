import type { NextFunction, Request, Response } from "express";
import { getSessionUser, type SessionUser } from "../modules/auth/auth.service";
import { AppError } from "../shared/errors";

export const SESSION_COOKIE = "crm_session";

declare global {
  namespace Express {
    interface Request {
      user: SessionUser; // set by requireAuth
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies[SESSION_COOKIE];
  const user = typeof token === "string" ? await getSessionUser(token) : undefined;
  if (!user) throw new AppError(401, "NOT_LOGGED_IN", "Please log in");
  req.user = user;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user.role !== "admin") {
    throw new AppError(403, "NOT_ALLOWED", "Only an admin can do this");
  }
  next();
}

// Everyone who is logged in can read. Only an admin can change.
export function adminWrites(req: Request, res: Response, next: NextFunction) {
  if (req.method === "GET") return next();
  requireAdmin(req, res, next);
}
