import { Request, Response, NextFunction } from "express";
import { env } from "../config/env";

/**
 * Configures Cross-Origin Resource Sharing so the independent Frontend
 * (Vite dev server or deployed origin) can communicate securely with the Backend API.
 */
export function corsMiddleware(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin;
  const allowAllInDev = !env.IS_PRODUCTION && env.FRONTEND_URLS.length === 0;

  if (origin) {
    const isAllowed =
      allowAllInDev ||
      env.FRONTEND_URLS.includes("*") ||
      env.FRONTEND_URLS.includes(origin);

    if (isAllowed) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Credentials", "true");
    }
  } else if (allowAllInDev) {
    res.setHeader("Access-Control-Allow-Origin", "*");
  }

  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization,X-Requested-With");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  return next();
}
