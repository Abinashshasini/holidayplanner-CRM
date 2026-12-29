import { Router } from "express";
import * as controller from "./settings.controller";

export const settingsRouter = Router();

// No "/:id": there is only one settings row
settingsRouter.get("/", controller.getOne);
settingsRouter.patch("/", controller.update);
