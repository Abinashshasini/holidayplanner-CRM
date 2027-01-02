import { Router } from "express";
import { requireAdmin } from "../../middleware/auth";
import * as controller from "./enquiries.controller";

export const enquiriesRouter = Router();

enquiriesRouter.get("/", controller.list);
enquiriesRouter.get("/inbox", controller.inbox); // must stay above /:id
enquiriesRouter.get("/people", requireAdmin, controller.people);
enquiriesRouter.post("/assign", requireAdmin, controller.assign);
enquiriesRouter.get("/:id", controller.getOne);
enquiriesRouter.post("/", controller.create);
enquiriesRouter.post("/:id/opened", controller.markOpened);
enquiriesRouter.patch("/:id", controller.update);
