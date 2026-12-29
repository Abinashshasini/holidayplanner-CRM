import type { CookieOptions, Request, Response } from "express";
import { env } from "../../config/env";
import { SESSION_COOKIE } from "../../middleware/auth";
import * as authService from "./auth.service";
import { changePasswordSchema, loginSchema } from "./auth.validation";

const cookieOptions: CookieOptions = {
  httpOnly: true, // page JavaScript cannot read it
  secure: env.NODE_ENV === "production", // HTTPS only
  sameSite: "lax", // not sent with POST requests from other sites
  path: "/",
};

export async function login(req: Request, res: Response) {
  const input = loginSchema.parse(req.body);
  const token = await authService.login(input);
  res.cookie(SESSION_COOKIE, token, {
    ...cookieOptions,
    maxAge: authService.SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
  res.json(await authService.getSessionUser(token));
}

export async function me(req: Request, res: Response) {
  res.json(req.user);
}

export async function logout(req: Request, res: Response) {
  await authService.logout(req.cookies[SESSION_COOKIE]);
  res.clearCookie(SESSION_COOKIE, cookieOptions).status(204).end();
}

export async function changePassword(req: Request, res: Response) {
  const input = changePasswordSchema.parse(req.body);
  await authService.changePassword(req.user.id, input);
  res.clearCookie(SESSION_COOKIE, cookieOptions).status(204).end();
}
