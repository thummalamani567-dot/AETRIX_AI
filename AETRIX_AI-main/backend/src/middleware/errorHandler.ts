import { Request, Response, NextFunction } from "express";

export function notFoundHandler(req: Request, res: Response) {
  return res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  console.error("[Server Error]:", err);
  const status = typeof err?.status === "number" ? err.status : 500;
  return res.status(status).json({
    error: err?.message || "Internal server error.",
  });
}
