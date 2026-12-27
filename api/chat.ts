import {
  buildDateTimeSystemBlock,
  getLiveDateSnapshot,
  tryAnswerDirectDateTimeQuery,
} from "../server/dateTimeContext.js";
import {
  AETRIX_META_END,
  AETRIX_META_START,
  buildAetrixSystemInstruction,
  runConversationalGemini,
} from "../server/assistantBrain.js";
import {
  buildInteractionInput,
  classifyGeminiError,
  getGeminiClient,
  parseJsonBody,
  setCorsHeaders,
} from "../server/geminiClient.js";

export default async function handler(req: any, res: any) {
  setCorsHeaders(res, "POST, OPTIONS");

  if (req.method === "OPTIONS") {
    res.setHeader("Content-Type", "application/json");
    return res.status(200).json({ ok: true });
  }

  if (req.method !== "POST") {
    res.setHeader("Content-Type", "application/json");
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const parsed = parseJsonBody(req);
    if (!parsed.ok) {
      res.setHeader("Content-Type", "application/json");
      return res.status(400).json({ error: "Invalid request payload." });
    }

    const { messages, model, customSystemInstruction, stream, timezone } = parsed.body;

    if (!messages || !Array.isArray(messages)) {
      res.setHeader("Content-Type", "application/json");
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
          res.flushHeaders?.();
          res.write(directAnswer);
          return res.end();
        }
        res.setHeader("Content-Type", "application/json");
        return res.status(200).json({ text: directAnswer });
      }
    }

    const ai = getGeminiClient();
    if (!ai) {
      console.error("[/api/chat] GEMINI_API_KEY is missing or invalid in environment.");
      res.setHeader("Content-Type", "application/json");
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
      res.setHeader("Content-Type", "application/json");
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

    res.setHeader("Content-Type", "application/json");
    return res.status(200).json({
      text: result.text,
      richContent: result.richContent,
    });
  } catch (err: any) {
    console.error("[/api/chat] Error:", err?.status || "", err?.message || err);
    if (res.headersSent) {
      return res.end();
    }
    const classified = classifyGeminiError(err);
    res.setHeader("Content-Type", "application/json");
    return res.status(classified.status).json({
      code: classified.code,
      error: classified.message,
    });
  }
}
