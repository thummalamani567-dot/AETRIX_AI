import {
  classifyGeminiError,
  getGeminiClient,
  parseJsonBody,
  setCorsHeaders,
} from "../server/geminiClient.js";

export default async function handler(req: any, res: any) {
  setCorsHeaders(res, "POST, OPTIONS");
  res.setHeader("Content-Type", "application/json");
  if (req.method === "OPTIONS") return res.status(200).json({ ok: true });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });

  try {
    const parsed = parseJsonBody(req);
    if (!parsed.ok) return res.status(400).json({ error: "Invalid request payload." });
    const { prompt, aspectRatio } = parsed.body;
    if (!prompt) return res.status(400).json({ error: "Prompt is required." });

    const ai = getGeminiClient();
    if (!ai) {
      console.error("[/api/generate-image] GEMINI_API_KEY is missing or invalid.");
      return res.status(503).json({
        code: "MISSING_API_KEY",
        error: "Image generation is not configured yet. Please contact the administrator.",
      });
    }

    const fallbacks = [
      "gemini-3.1-flash-lite-image",
      "gemini-nano-banana-3",
      "gemini-3-pro-image",
    ];
    let response: any;
    let lastErr: any;

    for (const model of fallbacks) {
      try {
        response = await ai.models.generateContent({
          model,
          contents: { parts: [{ text: prompt }] },
          config: { imageConfig: { aspectRatio: aspectRatio || "1:1" } },
        });
        break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (!response) throw lastErr || new Error("Image generation failed.");

    let imageUrl = "";
    for (const part of response?.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData?.data) {
        imageUrl = `data:image/png;base64,${part.inlineData.data}`;
        break;
      }
    }

    if (!imageUrl) {
      return res.status(502).json({ error: "No image was returned. Please try again." });
    }

    return res.status(200).json({ imageUrl });
  } catch (err: any) {
    console.error("[/api/generate-image] Error:", err?.status || "", err?.message || err);
    const classified = classifyGeminiError(err);
    return res.status(classified.status).json({
      code: classified.code,
      error: classified.message,
    });
  }
}
