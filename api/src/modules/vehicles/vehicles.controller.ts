import type { Request, Response } from "express";
import { idParamSchema } from "../../shared/validation";
import type { SessionUser } from "../auth/auth.service";
import * as vehiclesService from "./vehicles.service";
import { createVehicleSchema, updateVehicleSchema } from "./vehicles.validation";

type Vehicle = Awaited<ReturnType<typeof vehiclesService.getVehicle>>;

// Sales must not see our cost, so it is removed here and not in the dashboard
function hideVehiclePrices(vehicle: Vehicle, user: SessionUser) {
  if (user.role === "admin") return vehicle;
  const { pricePerDay, ...safeVehicle } = vehicle;
  return safeVehicle;
}

export async function list(req: Request, res: Response) {
  const vehicles = await vehiclesService.listVehicles();
  res.json(vehicles.map((vehicle) => hideVehiclePrices(vehicle, req.user)));
}

export async function getOne(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json(hideVehiclePrices(await vehiclesService.getVehicle(id), req.user));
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
