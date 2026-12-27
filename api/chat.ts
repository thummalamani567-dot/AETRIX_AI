import { GoogleGenAI } from "@google/genai";
import {
  buildDateTimeSystemBlock,
  getLiveDateSnapshot,
  tryAnswerDirectDateTimeQuery,
} from "../server/dateTimeContext";
import {
  AETRIX_META_END,
  AETRIX_META_START,
  buildAetrixSystemInstruction,
  runConversationalGemini,
} from "../server/assistantBrain";

let cachedGenAI: any = null;
function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "invalid_key" || apiKey === "placeholder") {
    return null;
  }

  if (!cachedGenAI) {
    delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
    delete process.env.GOOGLE_GHA_CREDS_PATH;
    delete process.env.GCP_PROJECT;
    delete process.env.GOOGLE_CLOUD_PROJECT;
    delete process.env.GCLOUD_PROJECT;
    delete process.env.GOOGLE_GENAI_USE_VERTEXAI;

    cachedGenAI = new GoogleGenAI({
      apiKey,
      vertexai: false,
      enterprise: false,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedGenAI;
}

function buildInteractionInput(messages: any[]) {
  const cleaned = messages.filter((m: any) => {
    if (!m || m.isError) return false;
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
        if (attType.startsWith("text/") || /\.(txt|csv|json|xml|md)$/i.test(attName)) {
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
            // ignore decode errors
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

export default async function handler(req: any, res: any) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).json({ ok: true });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const { messages, model, customSystemInstruction, stream, timezone } = body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const liveDateSnapshot = getLiveDateSnapshot(timezone);
    const latestUserMsg = [...messages]
      .reverse()
      .find((m: any) => m?.role === "user" && typeof m?.content === "string" && m.content.trim());

    if (latestUserMsg?.content) {
      const directAnswer = tryAnswerDirectDateTimeQuery(latestUserMsg.content, liveDateSnapshot);
      if (directAnswer) {
        if (stream) {
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.setHeader("Cache-Control", "no-cache, no-transform");
          res.setHeader("X-Accel-Buffering", "no");
          res.write(directAnswer);
          return res.end();
        }
        return res.status(200).json({ text: directAnswer });
      }
    }

    const ai = getGenAI();
    if (!ai) {
      console.error("[/api/chat] GEMINI_API_KEY is missing or invalid.");
      return res.status(503).json({
        error: "This service is temporarily unavailable. Please try again shortly.",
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

    return res.status(200).json({
      text: result.text,
      richContent: result.richContent,
    });
  } catch (err: any) {
    console.error("API error in /api/chat:", err);
    if (res.headersSent) {
      return res.end();
    }
    return res.status(500).json({
      error: "Unable to get a response right now. Please try again in a moment.",
    });
  }
}
