import { Router } from "express";
import aiRouter from "./ai.routes";
import { isSupabaseBackendConfigured } from "../config/supabase";
import { env } from "../config/env";

const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  return res.json({
    status: "ok",
    service: "aetrix-ai-backend",
    geminiConfigured: Boolean(
      env.GEMINI_API_KEY &&
        env.GEMINI_API_KEY !== "invalid_key" &&
        env.GEMINI_API_KEY !== "placeholder"
    ),
    supabaseConfigured: isSupabaseBackendConfigured(),
    timestamp: new Date().toISOString(),
  });
});

apiRouter.use("/", aiRouter);

export default apiRouter;
