import { Router } from "express";
import * as controller from "./customers.controller";

export const customersRouter = Router();

customersRouter.get("/", controller.list);
customersRouter.get("/:id", controller.getOne);
customersRouter.patch("/:id", controller.update);
