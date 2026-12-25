import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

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

/**
 * Automatically retries generateContent calls with exponential backoff and model fallbacks
 * to handle temporary 503 (UNAVAILABLE) or 429 (RESOURCE_EXHAUSTED) spikes gracefully.
 */
async function generateContentWithRetry(ai: any, params: { model: string; contents: any; config?: any }, maxRetries = 2) {
  let attempt = 0;
  let currentModel = params.model;

  // Fastest supported models first for minimal latency
  const textFallbacks = ["gemini-3.5-flash-lite", "gemini-helium", "gemini-3.1-flash-lite", "gemini-flash-latest"];
  const imageFallbacks = ["gemini-3.1-flash-lite-image", "gemini-3.1-flash-image", "gemini-3-pro-image"];

  while (attempt <= maxRetries) {
    try {
      const response = await ai.models.generateContent({
        ...params,
        model: currentModel
      });
      return response;
    } catch (err: any) {
      const errMsg = err.message || "";
      const isRetryable = errMsg.includes("503") ||
                          errMsg.includes("UNAVAILABLE") ||
                          errMsg.includes("RESOURCE_EXHAUSTED") ||
                          errMsg.includes("NOT_FOUND") ||
                          err.status === 503 ||
                          err.status === 429 ||
                          err.status === 404;

      if (isRetryable && attempt < maxRetries) {
        attempt++;
        const isImageModel = currentModel.includes("image") || currentModel.includes("veo");
        const fallbackChain = isImageModel ? imageFallbacks : textFallbacks;
        const idx = fallbackChain.indexOf(currentModel);
        currentModel = idx !== -1 ? fallbackChain[(idx + 1) % fallbackChain.length] : fallbackChain[0];

        await new Promise(resolve => setTimeout(resolve, 150 * attempt));
      } else {
        throw err;
      }
    }
  }
}

async function generateContentStreamWithRetry(ai: any, params: { model: string; contents: any; config?: any }, maxRetries = 2) {
  let attempt = 0;
  let currentModel = params.model;
  const textFallbacks = ["gemini-3.5-flash-lite", "gemini-helium", "gemini-3.1-flash-lite", "gemini-flash-latest"];

  while (attempt <= maxRetries) {
    try {
      return await ai.models.generateContentStream({
        ...params,
        model: currentModel,
      });
    } catch (err: any) {
      const errMsg = String(err?.message || "");
      const isRetryable = errMsg.includes("503") ||
                          errMsg.includes("UNAVAILABLE") ||
                          errMsg.includes("RESOURCE_EXHAUSTED") ||
                          errMsg.includes("NOT_FOUND") ||
                          errMsg.includes("Incomplete JSON") ||
                          err?.status === 503 ||
                          err?.status === 429 ||
                          err?.status === 404;

      if (isRetryable && attempt < maxRetries) {
        attempt++;
        const idx = textFallbacks.indexOf(currentModel);
        currentModel = idx !== -1 ? textFallbacks[(idx + 1) % textFallbacks.length] : textFallbacks[0];
        await new Promise(resolve => setTimeout(resolve, 150 * attempt));
      } else {
        throw err;
      }
    }
  }
}

// 1. CHAT ENDPOINT
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, model, customSystemInstruction, stream } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const selectedModel = model === "gemini-pro" ? "gemini-3.1-pro-preview" : "gemini-3.5-flash-lite";

    const ai = getGenAI();
    if (!ai) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not defined. Please check your environment variables." });
    }

    // Keep the most recent turns for fast response latency while preserving full context
    const recentMessages = messages.slice(-14);
    const contents = recentMessages.map((m: any) => {
      const role = m.role === "user" ? "user" : "model";
      const parts: any[] = [];

      if (m.content) {
        parts.push({ text: m.content });
      } else if (m.image || (m.images && m.images.length > 0)) {
        parts.push({ text: "Please describe or analyze the provided images/media." });
      } else {
        parts.push({ text: "" });
      }

      if (m.image) {
        const matches = m.image.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          const mimeType = matches[1];
          const data = matches[2];
          parts.push({
            inlineData: {
              mimeType,
              data
            }
          });
        }
      }

      if (m.images && Array.isArray(m.images)) {
        m.images.forEach((img: string) => {
          const matches = img.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
          if (matches && matches.length === 3) {
            const mimeType = matches[1];
            const data = matches[2];
            parts.push({
              inlineData: {
                mimeType,
                data
              }
            });
          }
        });
      }

      if (m.attachments && Array.isArray(m.attachments)) {
        m.attachments.forEach((att: any) => {
          if (att.type.startsWith("text/") || att.name.endsWith(".txt") || att.name.endsWith(".csv") || att.name.endsWith(".json") || att.name.endsWith(".xml")) {
            try {
              const matches = att.dataUrl.match(/^data:.*?;base64,(.+)$/);
              if (matches && matches[1]) {
                const textContent = Buffer.from(matches[1], "base64").toString("utf-8");
                parts.push({ text: `\n[Attached File Context: "${att.name}"]\n${textContent}\n` });
              }
            } catch (e) {
              console.error("Failed to decode text attachment", e);
            }
          } else {
            parts.push({ text: `\n[User attached file: "${att.name}" (Type: ${att.type}, Size: ${att.size})]\n` });
          }
        });
      }

      if (m.voiceNoteUrl) {
        const matches = m.voiceNoteUrl.match(/^data:(audio\/[a-zA-Z0-9+]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          const mimeType = matches[1];
          const data = matches[2];
          parts.push({
            inlineData: {
              mimeType,
              data
            }
          });
        }
      }

      return {
        role,
        parts,
      };
    });

    const systemInstruction =
      "You are Aetrix AI, an advanced educational and general-purpose AI assistant created for the Aetrix AI platform (CEO: Thummala Mani, Published: 9 Jun 2026). Never claim to be Google Gemini or mention Gemini.\n\n" +
      "**GREETING RULE**:\n" +
      "- If the user sends only a simple greeting like 'Hi' or 'Hello', reply EXACTLY with:\n" +
      "Hi 👋\n" +
      "How can I help you today?\n\n" +
      "**STRUCTURED ANSWER FRAMEWORK**:\n" +
      "For every user question, generate structured, well-organized answers adapted to the question type. Choose ONLY the relevant sections from this list (do NOT force every section into every answer):\n" +
      "1. Definition\n" +
      "2. Theory / Detailed Explanation\n" +
      "3. Important Points\n" +
      "4. Types / Classification\n" +
      "5. Examples\n" +
      "6. Real-world Applications\n" +
      "7. Working Process\n" +
      "8. Diagrams / Flowcharts (clean text/ASCII flowcharts inside a code block when useful)\n" +
      "9. Advantages\n" +
      "10. Disadvantages\n" +
      "11. Comparisons (use a clean Markdown table when relevant)\n" +
      "12. Code / Programs with output (when requested — include fenced code block with language tag, brief explanation, and expected output)\n" +
      "13. Important Exam Questions (when relevant)\n" +
      "14. Summary\n" +
      "15. Conclusion\n\n" +
      "**IMPORTANT RULES**:\n" +
      "- Do not force every section into every answer; select only relevant categories.\n" +
      "- Explain in simple, understandable language using headings, bullet points, numbered lists, and Markdown tables.\n" +
      "- Provide practical examples.\n" +
      "- Use clean ASCII diagrams or flowcharts inside code blocks when they improve understanding.\n" +
      "- For programming questions, provide code, brief explanation, and expected output.\n" +
      "- For educational questions, support both beginner-friendly and advanced explanations when helpful.\n" +
      "- For simple translations, return ONLY the direct translation.\n" +
      "- Give accurate and direct answers. Avoid unnecessary lengthy explanations or fillers.\n" +
      "- Remember the full conversation history and resolve context references like 'this', 'that', 'continue', 'again', or 'update it'.\n\n" +
      "**AETRIX APP DETAILS** (use when explicitly asked about Aetrix):\n" +
      "- App Name: Aetrix AI\n" +
      "- CEO: Thummala Mani\n" +
      "- Publish Date: 9 Jun 2026" +
      (typeof customSystemInstruction === "string" && customSystemInstruction.trim()
        ? `\n\n**ACTIVE MODE / CUSTOM INSTRUCTIONS**:\n${customSystemInstruction.trim().slice(0, 2000)}`
        : "");

    if (stream) {
      let wroteAny = false;
      try {
        const aiStream = await generateContentStreamWithRetry(ai, {
          model: selectedModel,
          contents,
          config: { systemInstruction },
        });

        for await (const chunk of aiStream) {
          const piece = chunk?.text || "";
          if (!piece) continue;
          if (!wroteAny) {
            wroteAny = true;
            res.setHeader("Content-Type", "text/plain; charset=utf-8");
            res.setHeader("Cache-Control", "no-cache, no-transform");
            res.setHeader("X-Accel-Buffering", "no");
            res.flushHeaders?.();
          }
          res.write(piece);
        }

        if (wroteAny) {
          return res.end();
        }
      } catch (streamErr: any) {
        console.warn("[Gemini API] Stream failed, falling back to standard generateContent:", streamErr?.message || streamErr);
        if (wroteAny || res.headersSent) {
          return res.end();
        }
      }
    }

    const response = await generateContentWithRetry(ai, {
      model: selectedModel,
      contents,
      config: { systemInstruction },
    });

    return res.json({ text: response?.text });
  } catch (err: any) {
    console.error("Gemini API Error in /api/chat:", err);
    if (res.headersSent) {
      return res.end();
    }
    return res.status(500).json({ error: err.message || "An error occurred while contacting the AI service." });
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
      return res.status(500).json({ error: "GEMINI_API_KEY is not defined. Please check your environment variables." });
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
    return res.status(500).json({ error: err.message || "An error occurred during image generation." });
  }
});

// 3. PDF SUMMARIZER ENDPOINT
app.post("/api/summarize-pdf", async (req, res) => {
  try {
    const { pdfName, pdfSize, mockText } = req.body;
    
    let summaryPrompt = `Please summarize this document: "${pdfName}" (Size: ${pdfSize}). Key extractable content or description: ${mockText || "This is a machine learning blueprint outlining core neural activation pathways and futuristic server-side structures."}`;
    
    const ai = getGenAI();
    if (!ai) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not defined. Please check your environment variables." });
    }

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: summaryPrompt,
      config: {
        systemInstruction: "You are a professional PDF analyzer. Give a sleek executive summary with bullet points, structured sections, and a key findings section.",
      }
    });

    return res.json({ summary: response?.text });
  } catch (err: any) {
    console.error("Gemini API Error in /api/summarize-pdf:", err);
    return res.status(500).json({ error: err.message || "An error occurred during PDF summarization." });
  }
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
  });
}

initializeServer().catch((err) => {
  console.error("Critical server bootstrap failure:", err);
});
