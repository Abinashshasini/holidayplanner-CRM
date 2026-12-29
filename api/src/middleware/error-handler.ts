import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../shared/errors";

function sendError(res: Response, status: number, code: string, message: string, fields?: object) {
  res.status(status).json({ error: { code, message, fields } });
}

export function notFoundHandler(req: Request, res: Response) {
  sendError(res, 404, "ROUTE_NOT_FOUND", "This URL does not exist");
}

// Express knows this is an error handler because it has four parameters
export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  if (err instanceof AppError) {
    return sendError(res, err.status, err.code, err.message);
  }

  if (err instanceof ZodError) {
    const fields = Object.fromEntries(
      err.issues.map((issue) => [issue.path.join(".") || "body", issue.message]),
    );
    return sendError(res, 400, "VALIDATION_ERROR", err.issues[0].message, fields);
  }

  // Drizzle puts the original Postgres error in err.cause
  switch (err.cause?.code) {
    case "23505": // UNIQUE
      return sendError(res, 409, "ALREADY_EXISTS", "This already exists");
    case "23503": // foreign key
      return req.method === "DELETE"
        ? sendError(res, 409, "IN_USE", "This is still being used")
        : sendError(res, 400, "INVALID_REFERENCE", "The linked item does not exist");
    case "23514": // CHECK
      return sendError(res, 400, "INVALID_VALUE", "One of the values is not allowed");
    case "23P01": // EXCLUDE
      return sendError(res, 409, "DATE_OVERLAP", "These dates overlap an existing rate");
  }

  // Errors from Express itself, such as broken JSON
  if (err.expose && err.status) {
    return sendError(res, err.status, "INVALID_REQUEST", "Invalid request");
  }

  console.error(err.cause ?? err);
  sendError(res, 500, "INTERNAL_ERROR", "Something went wrong");
}
