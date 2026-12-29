import type { Request, Response } from "express";
import { idParamSchema } from "../../shared/validation";
import * as citiesService from "./cities.service";
import { createCitySchema, updateCitySchema } from "./cities.validation";

export async function list(req: Request, res: Response) {
  res.json(await citiesService.listCities());
}

export async function getOne(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json(await citiesService.getCity(id));
}

export async function create(req: Request, res: Response) {
  const input = createCitySchema.parse(req.body);
  res.status(201).json(await citiesService.createCity(input));
}

export async function update(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updateCitySchema.parse(req.body);
  res.json(await citiesService.updateCity(id, input));
}

export async function remove(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  await citiesService.deleteCity(id);
  res.status(204).end();
}
