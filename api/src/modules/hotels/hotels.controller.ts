import type { Request, Response } from "express";
import { idParamSchema } from "../../shared/validation";
import * as hotelsService from "./hotels.service";
import { createHotelSchema, listHotelsQuerySchema, updateHotelSchema } from "./hotels.validation";

export async function list(req: Request, res: Response) {
  const query = listHotelsQuerySchema.parse(req.query);
  res.json(await hotelsService.listHotels(query));
}

export async function getOne(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json(await hotelsService.getHotel(id));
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
