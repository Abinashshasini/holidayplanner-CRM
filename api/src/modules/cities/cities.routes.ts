import { Router } from "express";
import * as controller from "./cities.controller";

export const citiesRouter = Router();

citiesRouter.get("/", controller.list);
citiesRouter.get("/:id", controller.getOne);
citiesRouter.post("/", controller.create);
citiesRouter.patch("/:id", controller.update);
citiesRouter.delete("/:id", controller.remove);
