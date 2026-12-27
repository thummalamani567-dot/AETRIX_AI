import express from "express";
import { createApiHubRouter } from "../server/apiHub/router.js";

const hubApp = express();
hubApp.use(express.json({ limit: "2mb" }));
hubApp.use("/api/hub", createApiHubRouter());
hubApp.use("/", createApiHubRouter());

export default function handler(req: any, res: any) {
  try {
    const rawUrl = typeof req.url === "string" ? req.url : "/";
    const parsed = new URL(rawUrl, "http://localhost");
    const routeParam = parsed.searchParams.get("route");

    if (routeParam !== null) {
      parsed.searchParams.delete("route");
      const cleanRoute = routeParam.replace(/^\/+/, "");
      const qs = parsed.searchParams.toString();
      req.url = `/${cleanRoute}${qs ? `?${qs}` : ""}`;
    } else if (parsed.pathname.startsWith("/api/hub")) {
      const stripped = parsed.pathname.slice("/api/hub".length) || "/";
      const qs = parsed.searchParams.toString();
      req.url = `${stripped.startsWith("/") ? stripped : `/${stripped}`}${qs ? `?${qs}` : ""}`;
    }

    return hubApp(req, res);
  } catch (err) {
    console.error("[API Hub Serverless Error]", err);
    if (!res.headersSent) {
      res.setHeader("Content-Type", "application/json");
      res.status(500).json({ error: "Unable to complete this request right now." });
    }
  }
}
