import type { Request, Response } from "express";
import { idParamSchema } from "../../shared/validation";
import * as dayTemplatesService from "./day-templates.service";
import { createDayTemplateSchema, updateDayTemplateSchema } from "./day-templates.validation";

export async function list(req: Request, res: Response) {
  res.json(await dayTemplatesService.listDayTemplates());
}

export async function getOne(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json(await dayTemplatesService.getDayTemplate(id));
}

export async function create(req: Request, res: Response) {
  const input = createDayTemplateSchema.parse(req.body);
  res.status(201).json(await dayTemplatesService.createDayTemplate(input));
}

export async function update(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updateDayTemplateSchema.parse(req.body);
  res.json(await dayTemplatesService.updateDayTemplate(id, input));
}

export async function remove(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  await dayTemplatesService.deleteDayTemplate(id);
  res.status(204).end();
}
