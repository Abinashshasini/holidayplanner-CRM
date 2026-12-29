import { Router } from "express";
import * as controller from "./places.controller";

export const placesRouter = Router();

placesRouter.get("/", controller.list);
placesRouter.get("/:id", controller.getOne);
placesRouter.post("/", controller.create);
placesRouter.patch("/:id", controller.update);
placesRouter.delete("/:id", controller.remove);
