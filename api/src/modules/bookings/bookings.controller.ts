import type { Request, Response } from "express";
import { idParamSchema } from "../../shared/validation";
import * as bookingsService from "./bookings.service";
import {
  driverParamsSchema,
  driverSchema,
  listBookingsQuerySchema,
  openBookingSchema,
  paymentParamsSchema,
  paymentSchema,
  sentSchema,
  stayParamsSchema,
  staySchema,
  updateBookingSchema,
} from "./bookings.validation";

export async function list(req: Request, res: Response) {
  res.json(await bookingsService.listBookings(listBookingsQuerySchema.parse(req.query)));
}

export async function getOne(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json(await bookingsService.getBooking(id));
}

export async function open(req: Request, res: Response) {
  const { quoteId } = openBookingSchema.parse(req.body);
  res.json(await bookingsService.openBookingFor(quoteId));
}

export async function update(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const { guestName } = updateBookingSchema.parse(req.body);
  res.json(await bookingsService.updateBooking(id, guestName));
}

export async function addPayment(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.status(201).json(await bookingsService.addPayment(id, paymentSchema.parse(req.body), req.user));
}

export async function removePayment(req: Request, res: Response) {
  const { id, paymentId } = paymentParamsSchema.parse(req.params);
  res.json(await bookingsService.removePayment(id, paymentId));
}

export async function updateStay(req: Request, res: Response) {
  const { id, stayId } = stayParamsSchema.parse(req.params);
  res.json(await bookingsService.updateStay(id, stayId, staySchema.parse(req.body)));
}

export async function listDrivers(req: Request, res: Response) {
  res.json(await bookingsService.listDrivers());
}

export async function addDriver(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.status(201).json(await bookingsService.addDriver(id, driverSchema.parse(req.body)));
}

export async function updateDriver(req: Request, res: Response) {
  const { id, driverId } = driverParamsSchema.parse(req.params);
  res.json(await bookingsService.updateDriver(id, driverId, driverSchema.parse(req.body)));
}

export async function removeDriver(req: Request, res: Response) {
  const { id, driverId } = driverParamsSchema.parse(req.params);
  res.json(await bookingsService.removeDriver(id, driverId));
}

export async function markSent(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json(await bookingsService.markSent(id, sentSchema.parse(req.body)));
}
