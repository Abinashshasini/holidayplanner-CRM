import type { Request, Response } from "express";
import { idParamSchema } from "../../shared/validation";
import * as usersService from "./users.service";
import { createUserSchema, resetPasswordSchema, updateUserSchema } from "./users.validation";

export async function list(req: Request, res: Response) {
  res.json(await usersService.listUsers());
}

export async function getOne(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json(await usersService.getUser(id));
}

export async function create(req: Request, res: Response) {
  const input = createUserSchema.parse(req.body);
  res.status(201).json(await usersService.createUser(input));
}

export async function update(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updateUserSchema.parse(req.body);
  res.json(await usersService.updateUser(id, input, req.user));
}

export async function resetPassword(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = resetPasswordSchema.parse(req.body);
  await usersService.resetPassword(id, input);
  res.status(204).end();
}
