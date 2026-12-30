import type { Request, Response } from "express";
import { idParamSchema } from "../../shared/validation";
import type { SessionUser } from "../auth/auth.service";
import { previewOptions } from "./quotes.builder";
import * as quotesService from "./quotes.service";
import type { QuoteOption } from "./quotes.types";
import {
  listQuotesQuerySchema,
  quoteInputSchema,
  quoteStatusSchema,
  roomsQuerySchema,
} from "./quotes.validation";

function hideOptionCosts({ costs, ...option }: QuoteOption) {
  return option;
}

// Sales see the selling price, but not our cost or margin
function hideCosts(quote: quotesService.FullQuote, user: SessionUser) {
  if (user.role === "admin") return quote;
  const { marginPercent, vehicle, options, ...safeQuote } = quote;
  let safeVehicle = null;
  if (vehicle) {
    const { pricePerDay, ...rest } = vehicle;
    safeVehicle = rest;
  }
  return { ...safeQuote, vehicle: safeVehicle, options: options.map(hideOptionCosts) };
}

export async function defaults(req: Request, res: Response) {
  res.json(await quotesService.getDefaults());
}

export async function rooms(req: Request, res: Response) {
  res.json(await quotesService.listRooms(roomsQuerySchema.parse(req.query)));
}

export async function preview(req: Request, res: Response) {
  const input = quoteInputSchema.parse(req.body);
  const previews = await previewOptions(input);
  res.json(
    previews.map((item) => {
      if (item.error !== undefined || req.user.role === "admin") return item;
      return { ...item, option: hideOptionCosts(item.option) };
    }),
  );
}

export async function list(req: Request, res: Response) {
  res.json(await quotesService.listQuotes(listQuotesQuerySchema.parse(req.query)));
}

export async function getOne(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.json(hideCosts(await quotesService.getQuote(id), req.user));
}

export async function create(req: Request, res: Response) {
  const input = quoteInputSchema.parse(req.body);
  res.status(201).json(hideCosts(await quotesService.createQuote(input, req.user), req.user));
}

export async function replace(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = quoteInputSchema.parse(req.body);
  res.json(hideCosts(await quotesService.updateQuote(id, input, req.user), req.user));
}

export async function createVersion(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  res.status(201).json(hideCosts(await quotesService.createVersion(id, req.user), req.user));
}

export async function changeStatus(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = quoteStatusSchema.parse(req.body);
  res.json(hideCosts(await quotesService.changeStatus(id, input), req.user));
}
