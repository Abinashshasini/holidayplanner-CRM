import { Router } from "express";
import * as controller from "./users.controller";

export const usersRouter = Router();

usersRouter.get("/", controller.list);
usersRouter.get("/:id", controller.getOne);
usersRouter.post("/", controller.create);
usersRouter.patch("/:id", controller.update);
usersRouter.post("/:id/reset-password", controller.resetPassword);
