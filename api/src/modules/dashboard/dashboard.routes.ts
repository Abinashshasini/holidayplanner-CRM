import { Router, type Request, type Response } from "express";
import { getDashboard } from "./dashboard.service";

export const dashboardRouter = Router();

// One request for the whole home page, instead of eight small ones
dashboardRouter.get("/", async (req: Request, res: Response) => {
  res.json(await getDashboard(req.user));
});
