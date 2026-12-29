import { Router } from "express";
import * as controller from "./hotel-rates.controller";

// mergeParams gives these routes the :hotelId from the parent URL in app.ts
export const hotelRatesRouter = Router({ mergeParams: true });

hotelRatesRouter.get("/", controller.list);
hotelRatesRouter.post("/", controller.create);
hotelRatesRouter.patch("/:rateId", controller.update);
hotelRatesRouter.delete("/:rateId", controller.remove);
