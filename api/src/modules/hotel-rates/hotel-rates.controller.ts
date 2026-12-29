import type { Request, Response } from "express";
import * as hotelRatesService from "./hotel-rates.service";
import {
  createRateSchema,
  hotelIdParamSchema,
  rateParamsSchema,
  updateRateSchema,
} from "./hotel-rates.validation";

export async function list(req: Request, res: Response) {
  const { hotelId } = hotelIdParamSchema.parse(req.params);
  res.json(await hotelRatesService.listHotelRates(hotelId));
}

export async function create(req: Request, res: Response) {
  const { hotelId } = hotelIdParamSchema.parse(req.params);
  const input = createRateSchema.parse(req.body);
  res.status(201).json(await hotelRatesService.createHotelRate(hotelId, input));
}

export async function update(req: Request, res: Response) {
  const { hotelId, rateId } = rateParamsSchema.parse(req.params);
  const input = updateRateSchema.parse(req.body);
  res.json(await hotelRatesService.updateHotelRate(hotelId, rateId, input));
}

export async function remove(req: Request, res: Response) {
  const { hotelId, rateId } = rateParamsSchema.parse(req.params);
  await hotelRatesService.deleteHotelRate(hotelId, rateId);
  res.status(204).end();
}
