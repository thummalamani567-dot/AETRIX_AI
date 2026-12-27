import { hasGeminiApiKey, setCorsHeaders } from "../server/geminiClient.js";

export default function handler(req: any, res: any) {
  setCorsHeaders(res, "GET, OPTIONS");
  res.setHeader("Content-Type", "application/json");
  if (req.method === "OPTIONS") {
    return res.status(200).json({ ok: true });
  }
  return res.status(200).json({
    status: "ok",
    aiConfigured: hasGeminiApiKey(),
  });
}
