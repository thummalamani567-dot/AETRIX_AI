import { getLiveDateSnapshot } from "../server/dateTimeContext";

export default function handler(req: any, res: any) {
  try {
    res.setHeader("Content-Type", "application/json");
    const snapshot = getLiveDateSnapshot(req.query?.timezone);
    return res.status(200).json(snapshot);
  } catch (err) {
    console.error("[API Time Serverless Error]", err);
    res.setHeader("Content-Type", "application/json");
    return res.status(500).json({ error: "Unable to read server time right now." });
  }
}
