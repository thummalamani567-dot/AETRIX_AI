import express from "express";
import fs from "fs";
import path from "path";
import { env } from "./config/env";
import { corsMiddleware } from "./middleware/cors";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import apiRouter from "./routes";

const app = express();

// Core middleware
app.use(corsMiddleware);
app.use(express.json({ limit: "20mb" }));

// Mount API routes
app.use("/api", apiRouter);

// Optional static frontend serving for unified production deployments
if (env.IS_PRODUCTION && !env.IS_VERCEL) {
  const frontendDistCandidates = [
    path.resolve(process.cwd(), "../frontend/dist"),
    path.resolve(process.cwd(), "frontend/dist"),
  ];
  const frontendDistPath = frontendDistCandidates.find((p) => fs.existsSync(p));

  if (frontendDistPath) {
    app.use(express.static(frontendDistPath));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) {
        return next();
      }
      return res.sendFile(path.join(frontendDistPath, "index.html"));
    });
  }
}

// 404 & error handlers
app.use("/api/*", notFoundHandler);
app.use(errorHandler);

// Start standalone HTTP server (skipped on Vercel serverless runtime)
if (!env.IS_VERCEL) {
  app.listen(env.PORT, "0.0.0.0", () => {
    console.log(`AETRIX AI backend running on http://localhost:${env.PORT}`);
  });
}

export default app;
