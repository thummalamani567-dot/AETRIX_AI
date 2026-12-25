import { GoogleGenAI } from "@google/genai";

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

const FAST_TEXT_FALLBACKS = [
  "gemini-3.5-flash-lite",
  "gemini-helium",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
];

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
        const idx = FAST_TEXT_FALLBACKS.indexOf(currentModel);
        currentModel =
          idx !== -1
            ? FAST_TEXT_FALLBACKS[(idx + 1) % FAST_TEXT_FALLBACKS.length]
            : FAST_TEXT_FALLBACKS[0];
        await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
      } else {
        throw err;
      }
    }
  }
}

async function generateContentStreamWithRetry(
  ai: any,
  params: { model: string; contents: any; config?: any },
  maxRetries = 2
) {
  let attempt = 0;
  let currentModel = params.model;

  while (attempt <= maxRetries) {
    try {
      return await ai.models.generateContentStream({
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
        errMsg.includes("Incomplete JSON") ||
        err?.status === 503 ||
        err?.status === 429 ||
        err?.status === 404;

      if (isRetryable && attempt < maxRetries) {
        attempt++;
        const idx = FAST_TEXT_FALLBACKS.indexOf(currentModel);
        currentModel =
          idx !== -1
            ? FAST_TEXT_FALLBACKS[(idx + 1) % FAST_TEXT_FALLBACKS.length]
            : FAST_TEXT_FALLBACKS[0];
        await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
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
    const { messages, model, customSystemInstruction, stream } = body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const selectedModel =
      model === "gemini-pro" ? "gemini-3.1-pro-preview" : "gemini-3.5-flash-lite";

    const ai = getGenAI();
    if (!ai) {
      return res.status(500).json({
        error: "GEMINI_API_KEY is not configured in Vercel environment variables.",
      });
    }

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
          }
          res.write(piece);
        }

        if (wroteAny) {
          return res.end();
        }
      } catch (streamErr: any) {
        console.warn("Stream failed, falling back to generateContent:", streamErr?.message || streamErr);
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

    return res.status(200).json({ text: response?.text || "" });
  } catch (err: any) {
    console.error("API error in /api/chat:", err);
    if (res.headersSent) {
      return res.end();
    }
    return res.status(500).json({
      error: err?.message || "An error occurred while contacting the AI service.",
    });
  }
}
