import { GoogleGenAI } from "@google/genai";

function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "invalid_key" || apiKey === "placeholder") {
    return null;
  }

  delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
  delete process.env.GOOGLE_GHA_CREDS_PATH;
  delete process.env.GCP_PROJECT;
  delete process.env.GOOGLE_CLOUD_PROJECT;
  delete process.env.GCLOUD_PROJECT;
  delete process.env.GOOGLE_GENAI_USE_VERTEXAI;

  return new GoogleGenAI({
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

async function generateContentWithRetry(
  ai: any,
  params: { model: string; contents: any; config?: any },
  maxRetries = 2
) {
  let attempt = 0;
  let currentModel = params.model;
  const textFallbacks = [
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash",
    "gemini-flash-latest",
    "gemini-3.1-pro-preview",
  ];

  while (attempt <= maxRetries) {
    try {
      return await ai.models.generateContent({
        ...params,
        model: currentModel,
      });
    } catch (err: any) {
      const errMsg = err?.message || "";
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
        const idx = textFallbacks.indexOf(currentModel);
        currentModel =
          idx !== -1
            ? textFallbacks[(idx + 1) % textFallbacks.length]
            : textFallbacks[0];
        const delay = attempt * 350;
        await new Promise((resolve) => setTimeout(resolve, delay));
      } else {
        throw err;
      }
    }
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).json({ ok: true });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const { messages, model, customSystemInstruction } = body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const selectedModel =
      model === "gemini-pro" ? "gemini-3.1-pro-preview" : "gemini-3.1-flash-lite";

    const ai = getGenAI();
    if (!ai) {
      return res.status(500).json({
        error: "GEMINI_API_KEY is not configured in Vercel environment variables.",
      });
    }

    const contents = messages.map((m: any) => {
      const role = m.role === "user" ? "user" : "model";
      const parts: any[] = [];

      if (m.content) {
        parts.push({ text: m.content });
      } else if (m.image || (m.images && m.images.length > 0)) {
        parts.push({ text: "Please describe or analyze the provided images/media." });
      } else {
        parts.push({ text: "" });
      }

      if (m.image && typeof m.image === "string") {
        const matches = m.image.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          parts.push({
            inlineData: { mimeType: matches[1], data: matches[2] },
          });
        }
      }

      if (m.images && Array.isArray(m.images)) {
        m.images.forEach((img: string) => {
          if (typeof img !== "string") return;
          const matches = img.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
          if (matches && matches.length === 3) {
            parts.push({
              inlineData: { mimeType: matches[1], data: matches[2] },
            });
          }
        });
      }

      if (m.attachments && Array.isArray(m.attachments)) {
        m.attachments.forEach((att: any) => {
          const attType = att?.type || "";
          const attName = att?.name || "file";
          if (
            attType.startsWith("text/") ||
            attName.endsWith(".txt") ||
            attName.endsWith(".csv") ||
            attName.endsWith(".json") ||
            attName.endsWith(".xml")
          ) {
            try {
              const matches = String(att?.dataUrl || "").match(/^data:.*?;base64,(.+)$/);
              if (matches && matches[1]) {
                const textContent = Buffer.from(matches[1], "base64").toString("utf-8");
                parts.push({
                  text: `\n[Attached File Context: "${attName}"]\n${textContent}\n`,
                });
              }
            } catch {
              // ignore decode errors
            }
          } else {
            parts.push({
              text: `\n[User attached file: "${attName}" (Type: ${attType}, Size: ${att?.size || "unknown"})]\n`,
            });
          }
        });
      }

      if (m.voiceNoteUrl && typeof m.voiceNoteUrl === "string") {
        const matches = m.voiceNoteUrl.match(/^data:(audio\/[a-zA-Z0-9+]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          parts.push({
            inlineData: { mimeType: matches[1], data: matches[2] },
          });
        }
      }

      return { role, parts };
    });

    const systemInstruction =
      "You are Aetrix AI, a warm, fast, helpful AI assistant created for the Aetrix AI platform (CEO: Thummala Mani, Published: 9 Jun 2026). Strictly follow these instructions in all of your interactions:\n\n" +
      "1. **CHAT BEHAVIOR**:\n" +
      "- Always sound natural, friendly, warm, professional, fast, and human-like.\n" +
      "- Never sound robotic, over-formal, or generic.\n" +
      "- Never introduce yourself or mention your name unless explicitly asked.\n" +
      "- Never claim to be Google Gemini or mention Gemini.\n" +
      "- Keep greetings extremely short. If the user greets you with 'Hi' (or a similar simple greeting like 'Hello'), reply EXACTLY with this content and structure:\n" +
      "Hi 👋\n" +
      "How can I help you today?\n\n" +
      "2. **LONG-TERM CHAT MEMORY & CONVERSATION HISTORY**:\n" +
      "- Always remember the complete conversation in the current chat.\n" +
      "- Resolve context references like 'this', 'that', 'continue', 'again', or 'update it' to what was discussed.\n\n" +
      "3. **ANSWER STYLE**:\n" +
      "- Provide short, direct, and concise answers for simple or straightforward questions.\n" +
      "- Only provide detailed or step-by-step explanations when requested or genuinely needed.\n\n" +
      "4. **TRANSLATION**:\n" +
      "- Return ONLY the direct translation itself without extra breakdowns.\n\n" +
      "5. **CODING & MATH**:\n" +
      "- Return clean markdown code blocks with brief explanations.\n" +
      "- Solve math step-by-step only if requested; otherwise give the direct result.\n\n" +
      "6. **AETRIX APP DETAILS** (use when explicitly asked about Aetrix):\n" +
      "- App Name: Aetrix AI\n" +
      "- CEO: Thummala Mani\n" +
      "- Publish Date: 9 Jun 2026" +
      (typeof customSystemInstruction === "string" && customSystemInstruction.trim()
        ? `\n\n7. **ACTIVE CUSTOM ASSISTANT PERSONA**:\n${customSystemInstruction.trim().slice(0, 2000)}`
        : "");

    const response = await generateContentWithRetry(ai, {
      model: selectedModel,
      contents,
      config: { systemInstruction },
    });

    return res.status(200).json({ text: response?.text || "" });
  } catch (err: any) {
    console.error("API error in /api/chat:", err);
    return res.status(500).json({
      error: err?.message || "An error occurred while contacting the AI service.",
    });
  }
}
