import { Router } from "express";
import { requireAdmin } from "../../middleware/auth";
import * as controller from "./bookings.controller";

export const bookingsRouter = Router();

bookingsRouter.get("/", controller.list);
bookingsRouter.get("/drivers", controller.listDrivers); // before "/:id", or "drivers" is read as an id
bookingsRouter.get("/:id", controller.getOne);
bookingsRouter.post("/", controller.open);
bookingsRouter.patch("/:id", controller.update);
bookingsRouter.post("/:id/payments", controller.addPayment);
bookingsRouter.delete("/:id/payments/:paymentId", requireAdmin, controller.removePayment); // it is money
bookingsRouter.put("/:id/stays/:stayId", controller.updateStay);
bookingsRouter.post("/:id/drivers", controller.addDriver);
bookingsRouter.put("/:id/drivers/:driverId", controller.updateDriver);
bookingsRouter.delete("/:id/drivers/:driverId", controller.removeDriver);
bookingsRouter.post("/:id/sent", controller.markSent);
