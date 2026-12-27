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

export default async function handler(req: any, res: any) {
  res.setHeader("Content-Type", "application/json");
  if (req.method === "OPTIONS") return res.status(200).json({ ok: true });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const { prompt, aspectRatio } = body;
    if (!prompt) return res.status(400).json({ error: "Prompt is required." });

    const ai = getGenAI();
    if (!ai) {
      console.error("[/api/generate-image] GEMINI_API_KEY is missing or invalid.");
      return res.status(503).json({
        error: "Image generation is temporarily unavailable. Please try again shortly.",
      });
    }

    const fallbacks = [
      "gemini-3.1-flash-lite-image",
      "gemini-3.1-flash-image",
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
      return res.status(500).json({ error: "No image data returned." });
    }

    return res.status(200).json({ imageUrl });
  } catch (err: any) {
    console.error("API error in /api/generate-image:", err);
    return res.status(500).json({
      error: "Unable to generate the image right now. Please try again shortly.",
    });
  }
}
