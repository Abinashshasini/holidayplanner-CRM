import type { Request, Response } from "express";
import { idParamSchema } from "../../shared/validation";
import * as customersService from "./customers.service";
import { listCustomersQuerySchema, updateCustomerSchema } from "./customers.validation";

export async function list(req: Request, res: Response) {
  const query = listCustomersQuerySchema.parse(req.query);
  res.json(await customersService.listCustomers(query, req.user));
}

export async function getOne(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json(await customersService.getCustomer(id, req.user));
}

export async function update(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updateCustomerSchema.parse(req.body);
  res.json(await customersService.updateCustomer(id, input, req.user));
}
