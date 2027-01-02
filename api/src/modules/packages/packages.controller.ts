import type { Request, Response } from "express";
import { idParamSchema } from "../../shared/validation";
import * as packagesService from "./packages.service";
import { createPackageSchema, renamePackageSchema } from "./packages.validation";

export async function list(req: Request, res: Response) {
  res.json(await packagesService.listPackages());
}

export async function create(req: Request, res: Response) {
  const input = createPackageSchema.parse(req.body);
  res.status(201).json(await packagesService.createPackage(input));
}

export async function rename(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const { title } = renamePackageSchema.parse(req.body);
  res.json(await packagesService.renamePackage(id, title));
}

export async function remove(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  await packagesService.deletePackage(id);
  res.status(204).end();
}
