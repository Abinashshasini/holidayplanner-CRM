import type { Request, Response } from "express";
import { idParamSchema } from "../../shared/validation";
import * as placesService from "./places.service";
import { createPlaceSchema, listPlacesQuerySchema, updatePlaceSchema } from "./places.validation";

export async function list(req: Request, res: Response) {
  const query = listPlacesQuerySchema.parse(req.query);
  res.json(await placesService.listPlaces(query));
}

export async function getOne(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json(await placesService.getPlace(id));
}

export async function create(req: Request, res: Response) {
  const input = createPlaceSchema.parse(req.body);
  res.status(201).json(await placesService.createPlace(input));
}

export async function update(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updatePlaceSchema.parse(req.body);
  res.json(await placesService.updatePlace(id, input));
}

export async function remove(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  await placesService.deletePlace(id);
  res.status(204).end();
}
