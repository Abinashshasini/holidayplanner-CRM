import type { Request, Response } from "express";
import { idParamSchema } from "../../shared/validation";
import * as vehiclesService from "./vehicles.service";
import { createVehicleSchema, updateVehicleSchema } from "./vehicles.validation";

export async function list(req: Request, res: Response) {
  res.json(await vehiclesService.listVehicles());
}

export async function getOne(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json(await vehiclesService.getVehicle(id));
}

export async function create(req: Request, res: Response) {
  const input = createVehicleSchema.parse(req.body);
  res.status(201).json(await vehiclesService.createVehicle(input));
}

export async function update(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updateVehicleSchema.parse(req.body);
  res.json(await vehiclesService.updateVehicle(id, input));
}
