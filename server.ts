import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { createApiHubRouter } from "./server/apiHub/router.js";
import { initApiHub } from "./server/apiHub/repoSync.js";
import {
  buildDateTimeSystemBlock,
  getLiveDateSnapshot,
  tryAnswerDirectDateTimeQuery,
} from "./server/dateTimeContext.js";
import {
  AETRIX_META_END,
  AETRIX_META_START,
  buildAetrixSystemInstruction,
  runConversationalGemini,
} from "./server/assistantBrain.js";
import {
  buildInteractionInput,
  classifyGeminiError,
  getGeminiClient,
  hasGeminiApiKey,
} from "./server/geminiClient.js";

dotenv.config();

// Resolve paths safely in both ESM and CJS bundle environments
const _filename = typeof __filename !== "undefined" ? __filename : fileURLToPath(import.meta.url);
const _dirname = typeof __dirname !== "undefined" ? path.dirname(_filename) : path.dirname(_filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "20mb" }));

// Health check endpoint for container and platform probes
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", aiConfigured: hasGeminiApiKey() });
});

// Live server date & time endpoint (defaults to Asia/Kolkata)
app.get("/api/time", (req, res) => {
  const snapshot = getLiveDateSnapshot(req.query.timezone);
  res.json(snapshot);
});

// Universal Public API Hub & Gateway routes
app.use("/api/hub", createApiHubRouter());

// ----------------------------------------------------
// API ENDPOINTS & HELPER FUNCTIONS
// ----------------------------------------------------

const FAST_TEXT_FALLBACKS = ["gemini-3.5-flash-lite", "gemini-helium"];
const IMAGE_FALLBACKS = ["gemini-3.1-flash-lite-image", "gemini-3-pro-image"];

/**
 * Automatically retries generateContent calls (used for image generation)
 * with exponential backoff and model fallbacks.
 */
async function generateContentWithRetry(
  ai: any,
  params: { model: string; contents: any; config?: any },
  maxRetries = 2
) {
  let attempt = 0;
  let currentModel = params.model;

  while (attempt <= maxRetries) {
    try {
      return await ai.models.generateContent({
        ...params,
        model: currentModel,
      });
    } catch (err: any) {
      const errMsg = String(err?.message || "");
      const isRetryable =
        errMsg.includes("503") ||
        errMsg.includes("UNAVAILABLE") ||
        errMsg.includes("RESOURCE_EXHAUSTED") ||
        errMsg.includes("NOT_FOUND") ||
        err?.status === 503 ||
        err?.status === 429 ||
        err?.status === 404;

      if (isRetryable && attempt < maxRetries) {
        attempt++;
        const isImageModel = currentModel.includes("image");
        const fallbackChain = isImageModel ? IMAGE_FALLBACKS : FAST_TEXT_FALLBACKS;
        const idx = fallbackChain.indexOf(currentModel);
        currentModel =
          idx !== -1 ? fallbackChain[(idx + 1) % fallbackChain.length] : fallbackChain[0];
        await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
      } else {
        throw err;
      }
    }
  }
}

// 1. CHAT ENDPOINT (Interactions API + low-latency streaming + reliable fallbacks)
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, model, customSystemInstruction, stream, timezone } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const liveDateSnapshot = getLiveDateSnapshot(timezone);
    const latestUserMsg = [...messages]
      .reverse()
      .find((m: any) => m?.role === "user" && typeof m?.content === "string" && m.content.trim());

    // Return exact server-computed answer immediately for direct date/time questions
    if (latestUserMsg?.content) {
      const directAnswer = tryAnswerDirectDateTimeQuery(latestUserMsg.content, liveDateSnapshot);
      if (directAnswer) {
        if (stream) {
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.setHeader("Cache-Control", "no-cache, no-transform");
          res.setHeader("X-Accel-Buffering", "no");
          res.flushHeaders?.();
          res.write(directAnswer);
          return res.end();
        }
        return res.json({ text: directAnswer });
      }
    }

    const ai = getGeminiClient();
    if (!ai) {
      console.error("[/api/chat] GEMINI_API_KEY is missing or invalid in environment.");
      return res.status(503).json({
        code: "MISSING_API_KEY",
        error: "AI service is not configured yet. Please contact the administrator.",
      });
    }

    const modelOrder =
      model === "gemini-pro"
        ? ["gemini-helium", "gemini-3.5-flash-lite"]
        : ["gemini-3.5-flash-lite", "gemini-helium"];

    const inputSteps = buildInteractionInput(messages);
    if (inputSteps.length === 0) {
      return res.status(400).json({ error: "Please enter a message." });
    }

    const singleTurnInput =
      inputSteps.length === 1 && inputSteps[0].type === "user_input"
        ? inputSteps[0].content
        : inputSteps;

    const liveDateBlock = buildDateTimeSystemBlock(liveDateSnapshot);
    const systemInstruction = buildAetrixSystemInstruction(
      liveDateBlock,
      customSystemInstruction
    );

    const result = await runConversationalGemini({
      ai,
      inputSteps,
      singleTurnInput,
      systemInstruction,
      latestUserText: latestUserMsg?.content || "",
      modelOrder,
      stream: Boolean(stream),
      onFirstChunk: () => {
        if (!res.headersSent) {
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.setHeader("Cache-Control", "no-cache, no-transform");
          res.setHeader("X-Accel-Buffering", "no");
          res.flushHeaders?.();
        }
      },
      onTextChunk: (chunk) => {
        res.write(chunk);
      },
    });

    if (result.streamed) {
      if (result.richContent) {
        res.write(`\n${AETRIX_META_START}${JSON.stringify(result.richContent)}${AETRIX_META_END}`);
      }
      return res.end();
    }

    return res.json({
      text: result.text,
      richContent: result.richContent,
    });
  } catch (err: any) {
    console.error("[/api/chat] Error:", err?.status || "", err?.message || err);
    if (res.headersSent) {
      return res.end();
    }
    const classified = classifyGeminiError(err);
    return res.status(classified.status).json({
      code: classified.code,
      error: classified.message,
    });
  }
});

// 2. IMAGE GENERATION ENDPOINT
app.post("/api/generate-image", async (req, res) => {
  try {
    const { prompt, aspectRatio } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required." });
    }

    const ai = getGeminiClient();
    if (!ai) {
      console.error("[/api/generate-image] GEMINI_API_KEY is missing or invalid.");
      return res.status(503).json({
        code: "MISSING_API_KEY",
        error: "Image generation is not configured yet. Please contact the administrator.",
      });
    }

    // Call real image generation model using gemini-3.1-flash-lite-image by default, wrapped in retry/fallback helper
    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.1-flash-lite-image",
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio || "1:1",
        },
      },
    });

    let imageUrl = "";
    for (const part of response?.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        const base64EncodeString = part.inlineData.data;
        imageUrl = `data:image/png;base64,` + base64EncodeString;
        break;
      }
    }

    if (!imageUrl) {
      throw new Error("No image data returned from Gemini.");
    }

    return res.json({ imageUrl });
  } catch (err: any) {
    console.error("[/api/generate-image] Error:", err?.status || "", err?.message || err);
    const classified = classifyGeminiError(err);
    return res.status(classified.status).json({
      code: classified.code,
      error: classified.message,
    });
  }
});

// 3. PDF SUMMARIZER ENDPOINT
app.post("/api/summarize-pdf", async (req, res) => {
  try {
    const { pdfName, pdfSize, mockText } = req.body;

    const summaryPrompt = `Please summarize this document: "${pdfName}" (Size: ${pdfSize}). Key extractable content or description: ${mockText || "Document overview requested."}`;

    const ai = getGeminiClient();
    if (!ai) {
      console.error("[/api/summarize-pdf] GEMINI_API_KEY is missing or invalid.");
      return res.status(503).json({
        code: "MISSING_API_KEY",
        error: "Document analysis is not configured yet. Please contact the administrator.",
      });
    }

    const interaction = await ai.interactions.create({
      model: "gemini-3.5-flash-lite",
      input: summaryPrompt,
      system_instruction:
        "You are a professional PDF analyzer. Give a sleek executive summary with bullet points, structured sections, and a key findings section.",
      generation_config: { thinking_level: "minimal" },
      store: false,
    });

    return res.json({ summary: interaction?.output_text || "" });
  } catch (err: any) {
    console.error("[/api/summarize-pdf] Error:", err?.status || "", err?.message || err);
    const classified = classifyGeminiError(err);
    return res.status(classified.status).json({
      code: classified.code,
      error: classified.message,
    });
  }
});

// Clean JSON fallback for unmatched API routes
app.all("/api/*", (req, res) => {
  console.warn(`[API] Unmatched endpoint: ${req.method} ${req.originalUrl}`);
  return res.status(404).json({ error: "This service is temporarily unavailable." });
});

// ----------------------------------------------------
// VITE OR STATIC SERVING MIDDLEWARE
// ----------------------------------------------------
async function initializeServer() {
  if (process.env.NODE_ENV !== "production") {
    let viteMiddleware: express.RequestHandler | null = null;
    const vitePromise = (async () => {
      try {
        const { createServer: createViteServer } = await import("vite");
        const vite = await createViteServer({
          server: { middlewareMode: true },
          appType: "spa",
        });
        viteMiddleware = vite.middlewares;
        console.log("Vite development middleware ready.");
      } catch (err) {
        console.error("Failed to initialize Vite middleware:", err);
      }
    })();

    app.use(async (req, res, next) => {
      if (req.path.startsWith("/api/")) {
        return next();
      }
      if (viteMiddleware) {
        return viteMiddleware(req, res, next);
      }
      await vitePromise;
      if (viteMiddleware) {
        return viteMiddleware(req, res, next);
      }
      next();
    });
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Aetrix AI server running on http://localhost:${PORT}`);
    // Start API Hub background sync scheduler without blocking server boot
    initApiHub();
  });
}

initializeServer().catch((err) => {
  console.error("Critical server bootstrap failure:", err);
});
