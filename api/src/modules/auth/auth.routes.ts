import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireAuth } from "../../middleware/auth";
import * as controller from "./auth.controller";

// 10 failed logins per 15 minutes from one IP address
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { error: { code: "TOO_MANY_ATTEMPTS", message: "Too many attempts. Try again later." } },
});

export const authRouter = Router();

authRouter.post("/login", loginLimiter, controller.login);
authRouter.get("/me", requireAuth, controller.me);
authRouter.post("/logout", requireAuth, controller.logout);
authRouter.post("/change-password", requireAuth, controller.changePassword);
