import { Router } from "express";
import * as controller from "./packages.controller";

export const packagesRouter = Router();

packagesRouter.get("/", controller.list);
packagesRouter.post("/", controller.create);
packagesRouter.patch("/:id", controller.rename);
packagesRouter.delete("/:id", controller.remove);
