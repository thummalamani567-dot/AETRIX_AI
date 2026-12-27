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
    const { pdfName, pdfSize, mockText } = body;

    const ai = getGenAI();
    if (!ai) {
      console.error("[/api/summarize-pdf] GEMINI_API_KEY is missing or invalid.");
      return res.status(503).json({
        error: "Document analysis is temporarily unavailable. Please try again shortly.",
      });
    }

    const summaryPrompt = `Please summarize this document: "${pdfName}" (Size: ${pdfSize}). Key extractable content or description: ${
      mockText || "Document overview requested."
    }`;

    const interaction = await ai.interactions.create({
      model: "gemini-3.5-flash-lite",
      input: summaryPrompt,
      system_instruction:
        "You are a professional PDF analyzer. Give a sleek executive summary with bullet points, structured sections, and a key findings section.",
      generation_config: { thinking_level: "minimal" },
      store: false,
    });

    return res.status(200).json({ summary: interaction?.output_text || "" });
  } catch (err: any) {
    console.error("API error in /api/summarize-pdf:", err);
    return res.status(500).json({
      error: "Unable to summarize this document right now. Please try again shortly.",
    });
  }
}
