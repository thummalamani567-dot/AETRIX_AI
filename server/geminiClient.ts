import { GoogleGenAI } from "@google/genai";

let cachedClient: GoogleGenAI | null = null;
let cachedKey = "";

export function getRawGeminiApiKey(): string {
  const key = (process.env.GEMINI_API_KEY || "").trim();
  if (!key || key === "invalid_key" || key === "placeholder") {
    return "";
  }
  return key;
}

export function hasGeminiApiKey(): boolean {
  return getRawGeminiApiKey().length > 0;
}

/**
 * Returns a shared GoogleGenAI client configured strictly with the server's
 * GEMINI_API_KEY environment variable. Re-initializes automatically if the key changes.
 */
export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = getRawGeminiApiKey();
  if (!apiKey) {
    return null;
  }

  if (!cachedClient || cachedKey !== apiKey) {
    // Prevent @google/genai from accidentally switching to Vertex AI / ADC credentials
    delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
    delete process.env.GOOGLE_GHA_CREDS_PATH;
    delete process.env.GCP_PROJECT;
    delete process.env.GOOGLE_CLOUD_PROJECT;
    delete process.env.GCLOUD_PROJECT;
    delete process.env.GOOGLE_GENAI_USE_VERTEXAI;

    cachedClient = new GoogleGenAI({
      apiKey,
      vertexai: false,
      enterprise: false,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    cachedKey = apiKey;
  }

  return cachedClient;
}

export interface ClassifiedAIError {
  status: number;
  code: string;
  message: string;
}

/**
 * Maps Gemini API, auth, quota, model, timeout, and network errors into distinct,
 * safe HTTP statuses and user-friendly messages without leaking keys or internal details.
 */
export function classifyGeminiError(err: any): ClassifiedAIError {
  const status = typeof err?.status === "number" ? err.status : 0;
  const raw = String(err?.message || err || "").toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    raw.includes("api_key_invalid") ||
    raw.includes("api key not valid") ||
    raw.includes("permission_denied") ||
    raw.includes("unauthenticated") ||
    raw.includes("invalid api key")
  ) {
    return {
      status: 503,
      code: "AUTH_ERROR",
      message: "AI service authentication failed. Please check the server configuration.",
    };
  }

  if (
    status === 429 ||
    raw.includes("resource_exhausted") ||
    raw.includes("quota") ||
    raw.includes("rate limit")
  ) {
    return {
      status: 429,
      code: "RATE_LIMITED",
      message: "AI usage limit reached right now. Please wait a moment and try again.",
    };
  }

  if (
    status === 404 ||
    raw.includes("not_found") ||
    raw.includes("model not found") ||
    raw.includes("is not found for api version")
  ) {
    return {
      status: 502,
      code: "MODEL_UNAVAILABLE",
      message: "The AI model is temporarily unavailable. Please try again shortly.",
    };
  }

  if (
    status === 504 ||
    status === 408 ||
    raw.includes("etimedout") ||
    raw.includes("timeout") ||
    raw.includes("timed out") ||
    raw.includes("deadline_exceeded") ||
    raw.includes("aborterror")
  ) {
    return {
      status: 504,
      code: "TIMEOUT",
      message: "The AI took too long to respond. Please try again.",
    };
  }

  if (
    status === 503 ||
    raw.includes("unavailable") ||
    raw.includes("overloaded") ||
    raw.includes("high demand")
  ) {
    return {
      status: 503,
      code: "OVERLOADED",
      message: "The AI service is busy right now. Please try again in a few seconds.",
    };
  }

  if (
    raw.includes("fetch failed") ||
    raw.includes("econnreset") ||
    raw.includes("enotfound") ||
    raw.includes("econnrefused") ||
    raw.includes("network")
  ) {
    return {
      status: 502,
      code: "NETWORK_ERROR",
      message: "Could not reach the AI service right now. Please try again shortly.",
    };
  }

  if (raw.includes("no response received")) {
    return {
      status: 502,
      code: "EMPTY_RESPONSE",
      message: "The AI returned an empty response. Please try asking again.",
    };
  }

  return {
    status: 500,
    code: "SERVER_ERROR",
    message: "Unable to generate a response right now. Please try again.",
  };
}

export function setCorsHeaders(res: any, methods = "POST, OPTIONS") {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", methods);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

export function parseJsonBody(req: any): { ok: true; body: any } | { ok: false } {
  const raw = req?.body;
  if (raw === undefined || raw === null) {
    return { ok: true, body: {} };
  }
  if (typeof raw === "string") {
    if (!raw.trim()) return { ok: true, body: {} };
    try {
      return { ok: true, body: JSON.parse(raw) };
    } catch {
      return { ok: false };
    }
  }
  if (Buffer.isBuffer(raw)) {
    const str = raw.toString("utf8").trim();
    if (!str) return { ok: true, body: {} };
    try {
      return { ok: true, body: JSON.parse(str) };
    } catch {
      return { ok: false };
    }
  }
  if (typeof raw === "object") {
    return { ok: true, body: raw };
  }
  return { ok: false };
}

/**
 * Cleans and normalizes conversation history into Interactions API input steps.
 * Strips failed/empty assistant placeholders so prior errors never pollute follow-up turns.
 */
export function buildInteractionInput(messages: any[]) {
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
