import { Router } from "express";
import * as controller from "./vehicles.controller";

export const vehiclesRouter = Router();

vehiclesRouter.get("/", controller.list);
vehiclesRouter.get("/:id", controller.getOne);
vehiclesRouter.post("/", controller.create);
vehiclesRouter.patch("/:id", controller.update);
