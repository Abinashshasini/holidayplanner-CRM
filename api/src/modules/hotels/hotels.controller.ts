import type { Request, Response } from "express";
import { idParamSchema } from "../../shared/validation";
import type { SessionUser } from "../auth/auth.service";
import * as hotelsService from "./hotels.service";
import { createHotelSchema, listHotelsQuerySchema, updateHotelSchema } from "./hotels.validation";

type Hotel = Awaited<ReturnType<typeof hotelsService.getHotel>>;

// Sales must not see our margin, so it is removed here and not in the dashboard
function hideHotelPrices(hotel: Hotel, user: SessionUser) {
  if (user.role === "admin") return hotel;
  const { margin, ...safeHotel } = hotel;
  return safeHotel;
}

export async function list(req: Request, res: Response) {
  const query = listHotelsQuerySchema.parse(req.query);
  const hotels = await hotelsService.listHotels(query);
  res.json(hotels.map((hotel) => hideHotelPrices(hotel, req.user)));
}

export async function getOne(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json(hideHotelPrices(await hotelsService.getHotel(id), req.user));
}

export async function create(req: Request, res: Response) {
  const input = createHotelSchema.parse(req.body);
  res.status(201).json(await hotelsService.createHotel(input));
}

export async function update(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updateHotelSchema.parse(req.body);
  res.json(await hotelsService.updateHotel(id, input));
}
