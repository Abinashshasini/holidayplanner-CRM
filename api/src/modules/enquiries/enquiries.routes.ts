import { Router } from "express";
import * as controller from "./enquiries.controller";

export const enquiriesRouter = Router();

enquiriesRouter.get("/", controller.list);
enquiriesRouter.get("/:id", controller.getOne);
enquiriesRouter.post("/", controller.create);
enquiriesRouter.patch("/:id", controller.update);
