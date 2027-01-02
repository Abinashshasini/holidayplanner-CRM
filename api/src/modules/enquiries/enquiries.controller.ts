import type { Request, Response } from "express";
import { idParamSchema } from "../../shared/validation";
import * as enquiriesService from "./enquiries.service";
import {
  assignEnquiriesSchema,
  createEnquirySchema,
  listEnquiriesQuerySchema,
  updateEnquirySchema,
} from "./enquiries.validation";

export async function list(req: Request, res: Response) {
  const query = listEnquiriesQuerySchema.parse(req.query);
  res.json(await enquiriesService.listEnquiries(query, req.user));
}

export async function getOne(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json(await enquiriesService.getEnquiry(id, req.user));
}

// For the number in the menu
export async function inbox(req: Request, res: Response) {
  res.json(await enquiriesService.getInbox(req.user));
}

export async function people(req: Request, res: Response) {
  res.json(await enquiriesService.listPeople());
}

export async function assign(req: Request, res: Response) {
  const input = assignEnquiriesSchema.parse(req.body);
  res.json(await enquiriesService.assignEnquiries(input, req.user));
}

export async function markOpened(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  await enquiriesService.markOpened(id, req.user);
  res.status(204).end();
}

export async function create(req: Request, res: Response) {
  const input = createEnquirySchema.parse(req.body);
  res.status(201).json(await enquiriesService.createEnquiry(input, req.user));
}

export async function update(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updateEnquirySchema.parse(req.body);
  res.json(await enquiriesService.updateEnquiry(id, input, req.user));
}
