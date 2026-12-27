import { getLiveDateSnapshot } from "../server/dateTimeContext.js";
import { setCorsHeaders } from "../server/geminiClient.js";

export default function handler(req: any, res: any) {
  setCorsHeaders(res, "GET, OPTIONS");
  res.setHeader("Content-Type", "application/json");
  if (req.method === "OPTIONS") {
    return res.status(200).json({ ok: true });
  }
  try {
    const snapshot = getLiveDateSnapshot(req.query?.timezone);
    return res.status(200).json(snapshot);
  } catch (err) {
    console.error("[API Time Serverless Error]", err);
    return res.status(500).json({ error: "Unable to read server time right now." });
  }
}
