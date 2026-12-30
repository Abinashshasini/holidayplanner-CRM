import { Router } from "express";
import * as controller from "./quotes.controller";

export const quotesRouter = Router();

// These must stay above "/:id", or Express would read "rooms" as an id
quotesRouter.get("/defaults", controller.defaults);
quotesRouter.get("/rooms", controller.rooms);
quotesRouter.post("/preview", controller.preview);

quotesRouter.get("/", controller.list);
quotesRouter.get("/:id", controller.getOne);
quotesRouter.post("/", controller.create);
quotesRouter.put("/:id", controller.replace); // PUT, because the whole quote is sent again
quotesRouter.post("/:id/versions", controller.createVersion);
quotesRouter.post("/:id/status", controller.changeStatus);
