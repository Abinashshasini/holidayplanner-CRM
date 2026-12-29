import type { Request, Response } from "express";
import * as settingsService from "./settings.service";
import { updateSettingsSchema } from "./settings.validation";

export async function getOne(req: Request, res: Response) {
  res.json(await settingsService.getSettings());
}

export async function update(req: Request, res: Response) {
  const input = updateSettingsSchema.parse(req.body);
  res.json(await settingsService.updateSettings(input));
}
