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
    const { pdfName, pdfSize, mockText } = parsed.body;

    const ai = getGeminiClient();
    if (!ai) {
      console.error("[/api/summarize-pdf] GEMINI_API_KEY is missing or invalid.");
      return res.status(503).json({
        code: "MISSING_API_KEY",
        error: "Document analysis is not configured yet. Please contact the administrator.",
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
    console.error("[/api/summarize-pdf] Error:", err?.status || "", err?.message || err);
    const classified = classifyGeminiError(err);
    return res.status(classified.status).json({
      code: classified.code,
      error: classified.message,
    });
  }
}
