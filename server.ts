import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { createApiHubRouter } from "./server/apiHub/router";
import { initApiHub } from "./server/apiHub/repoSync";
import {
  buildDateTimeSystemBlock,
  getLiveDateSnapshot,
  tryAnswerDirectDateTimeQuery,
} from "./server/dateTimeContext";
import {
  AETRIX_META_END,
  AETRIX_META_START,
  buildAetrixSystemInstruction,
  runConversationalGemini,
} from "./server/assistantBrain";

dotenv.config();

// Resolve paths safely in both ESM and CJS bundle environments
const _filename = typeof __filename !== "undefined" ? __filename : fileURLToPath(import.meta.url);
const _dirname = typeof __dirname !== "undefined" ? path.dirname(_filename) : path.dirname(_filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "20mb" }));

// Health check endpoint for container and platform probes
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Live server date & time endpoint (defaults to Asia/Kolkata)
app.get("/api/time", (req, res) => {
  const snapshot = getLiveDateSnapshot(req.query.timezone);
  res.json(snapshot);
});

// Universal Public API Hub & Gateway routes
app.use("/api/hub", createApiHubRouter());

// Lazy initializer for Google GenAI client
let genAIClient: any = null;
function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "invalid_key" || apiKey === "placeholder") {
    return null;
  }
  
  if (!genAIClient) {
    // Explicitly delete standard Google Cloud Platform environment variables to prevent 
    // @google/genai SDK from detecting GCP environment credentials / Application Default Credentials (ADC)
    // and using Vertex AI or attempting to generate an OAuth Bearer token, which results in
    // ACCESS_TOKEN_TYPE_UNSUPPORTED/401 unauthenticated errors.
    delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
    delete process.env.GOOGLE_GHA_CREDS_PATH;
    delete process.env.GCP_PROJECT;
    delete process.env.GOOGLE_CLOUD_PROJECT;
    delete process.env.GCLOUD_PROJECT;
    delete process.env.GOOGLE_GENAI_USE_VERTEXAI;

    genAIClient = new GoogleGenAI({
      apiKey: apiKey,
      vertexai: false,
      enterprise: false,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return genAIClient;
}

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

function buildInteractionInput(messages: any[]) {
  // Filter out empty assistant stubs or prior error messages so context stays clean and fast
  const cleaned = messages.filter((m: any) => {
    if (!m) return false;
    if (m.isError) return false;
    const hasText = typeof m.content === "string" && m.content.trim().length > 0;
    const hasMedia =
      Boolean(m.image) ||
      (Array.isArray(m.images) && m.images.length > 0) ||
      (Array.isArray(m.attachments) && m.attachments.length > 0) ||
      Boolean(m.voiceNoteUrl);
    if (!hasText && !hasMedia) return false;
    if (
      m.role === "assistant" &&
      typeof m.content === "string" &&
      (m.content.startsWith("Could not reach Aetrix AI:") ||
        m.content.startsWith("I couldn't complete that right now."))
    ) {
      return false;
    }
    return true;
  });

  const recent = cleaned.slice(-10);
  const mediaCutoff = Math.max(0, recent.length - 2);

  return recent.map((m: any, idx: number) => {
    const isUser = m.role === "user";
    const includeBinaryMedia = isUser && idx >= mediaCutoff;
    const contentBlocks: any[] = [];

    if (typeof m.content === "string" && m.content.trim()) {
      contentBlocks.push({ type: "text", text: m.content });
    } else if (includeBinaryMedia && (m.image || (m.images && m.images.length > 0))) {
      contentBlocks.push({ type: "text", text: "Please describe or analyze the provided image." });
    }

    if (includeBinaryMedia) {
      const imageList: string[] = [];
      if (typeof m.image === "string") imageList.push(m.image);
      if (Array.isArray(m.images)) {
        for (const img of m.images) {
          if (typeof img === "string" && !imageList.includes(img)) imageList.push(img);
        }
      }
      for (const img of imageList) {
        const match = img.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
        if (match && match[1] && match[2]) {
          contentBlocks.push({
            type: "image",
            mime_type: match[1],
            data: match[2],
          });
        }
      }

      if (typeof m.voiceNoteUrl === "string") {
        const match = m.voiceNoteUrl.match(/^data:(audio\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
        if (match && match[1] && match[2]) {
          contentBlocks.push({
            type: "audio",
            mime_type: match[1],
            data: match[2],
          });
        }
      }
    }

    if (Array.isArray(m.attachments)) {
      for (const att of m.attachments) {
        const attType = String(att?.type || "");
        const attName = String(att?.name || "file");
        if (
          attType.startsWith("text/") ||
          /\.(txt|csv|json|xml|md)$/i.test(attName)
        ) {
          try {
            const match = String(att?.dataUrl || "").match(/^data:.*?;base64,(.+)$/);
            if (match && match[1]) {
              const textContent = Buffer.from(match[1], "base64")
                .toString("utf-8")
                .slice(0, 12000);
              contentBlocks.push({
                type: "text",
                text: `\n[Attached File: "${attName}"]\n${textContent}\n`,
              });
            }
          } catch {
            // ignore attachment decode errors
          }
        } else {
          contentBlocks.push({
            type: "text",
            text: `\n[Attached File: "${attName}" (${attType}, ${att?.size || "unknown"})]\n`,
          });
        }
      }
    }

    if (contentBlocks.length === 0) {
      contentBlocks.push({ type: "text", text: "" });
    }

    return {
      type: isUser ? "user_input" : "model_output",
      content: contentBlocks,
    };
  });
}

function isRetryableAIError(err: any): boolean {
  const errMsg = String(err?.message || "");
  return (
    errMsg.includes("503") ||
    errMsg.includes("500") ||
    errMsg.includes("UNAVAILABLE") ||
    errMsg.includes("RESOURCE_EXHAUSTED") ||
    errMsg.includes("NOT_FOUND") ||
    errMsg.includes("Incomplete JSON") ||
    errMsg.includes("fetch failed") ||
    errMsg.includes("ECONNRESET") ||
    errMsg.includes("ETIMEDOUT") ||
    err?.status === 503 ||
    err?.status === 500 ||
    err?.status === 429 ||
    err?.status === 404
  );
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

    const ai = getGenAI();
    if (!ai) {
      return res.status(500).json({
        error: "GEMINI_API_KEY is not defined. Please check your environment variables.",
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
    console.error("Gemini API Error in /api/chat:", err);
    if (res.headersSent) {
      return res.end();
    }
    return res.status(500).json({
      error: "Unable to get a response right now. Please try again in a moment.",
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

    const ai = getGenAI();
    if (!ai) {
      console.error("[/api/generate-image] GEMINI_API_KEY is missing or invalid.");
      return res.status(503).json({ error: "Image generation is temporarily unavailable. Please try again shortly." });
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
    console.error("Gemini API Error in /api/generate-image:", err);
    return res.status(500).json({ error: "Unable to generate the image right now. Please try again shortly." });
  }
});

// 3. PDF SUMMARIZER ENDPOINT
app.post("/api/summarize-pdf", async (req, res) => {
  try {
    const { pdfName, pdfSize, mockText } = req.body;

    const summaryPrompt = `Please summarize this document: "${pdfName}" (Size: ${pdfSize}). Key extractable content or description: ${mockText || "Document overview requested."}`;

    const ai = getGenAI();
    if (!ai) {
      console.error("[/api/summarize-pdf] GEMINI_API_KEY is missing or invalid.");
      return res.status(503).json({ error: "Document analysis is temporarily unavailable. Please try again shortly." });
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
    console.error("Gemini API Error in /api/summarize-pdf:", err);
    return res.status(500).json({ error: "Unable to summarize this document right now. Please try again shortly." });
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
