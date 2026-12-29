import { Router } from "express";
import * as controller from "./day-templates.controller";

export const dayTemplatesRouter = Router();

dayTemplatesRouter.get("/", controller.list);
dayTemplatesRouter.get("/:id", controller.getOne);
dayTemplatesRouter.post("/", controller.create);
dayTemplatesRouter.patch("/:id", controller.update);
dayTemplatesRouter.delete("/:id", controller.remove);
