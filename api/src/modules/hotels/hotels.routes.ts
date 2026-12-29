import { Router } from "express";
import * as controller from "./hotels.controller";

export const hotelsRouter = Router();

hotelsRouter.get("/", controller.list);
hotelsRouter.get("/:id", controller.getOne);
hotelsRouter.post("/", controller.create);
hotelsRouter.patch("/:id", controller.update);
