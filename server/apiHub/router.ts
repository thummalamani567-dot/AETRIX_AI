import express from "express";
import {
  deleteApi,
  deleteCredentials,
  getAnalyticsSummary,
  getApiById,
  getCategories,
  getConfig,
  getCredentialMeta,
  queryApis,
  saveCredentials,
  updateApi,
  updateConfig,
} from "./registryStore.js";
import { reschedulePeriodicSync, syncFromPublicApisRepo } from "./repoSync.js";
import { executeApiRequest, testApiEntry } from "./gateway.js";
import { requireApiHubAdmin, verifyFirebaseIdToken, isRequestAdminEmail } from "./security.js";

function isValidApiId(id: string): boolean {
  return typeof id === "string" && id.length > 0 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

async function hasVerifiedAdminBearer(req: express.Request): Promise<boolean> {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7).trim();
  if (!token || token.startsWith("guest-token")) return false;
  const user = await verifyFirebaseIdToken(token);
  if (!user) return false;
  return isRequestAdminEmail(user.email, user.emailVerified);
}

export function createApiHubRouter(): express.Router {
  const router = express.Router();

  // Public overview (no credentials or secrets returned)
  router.get("/overview", (_req, res) => {
    const config = getConfig();
    const analytics = getAnalyticsSummary();
    const categories = getCategories();
    res.json({
      config,
      summary: {
        totalApis: analytics.totalApis,
        totalCategories: analytics.totalCategories,
        enabledCount: analytics.enabledCount,
        testedCount: analytics.testedCount,
        activeCount: analytics.activeCount,
        degradedCount: analytics.degradedCount,
        offlineCount: analytics.offlineCount,
        untestedCount: analytics.untestedCount,
        disabledCount: analytics.disabledCount,
        totalRequests: analytics.totalRequests,
        successRate: analytics.successRate,
        avgLatencyMs: analytics.avgLatencyMs,
        cacheHitRate: analytics.cacheHitRate,
      },
      topCategories: categories.slice(0, 8),
    });
  });

  // Searchable, paginated API catalog
  router.get("/apis", (req, res) => {
    const result = queryApis({
      search: typeof req.query.search === "string" ? req.query.search : undefined,
      categoryId: typeof req.query.categoryId === "string" ? req.query.categoryId : undefined,
      authType: typeof req.query.authType === "string" ? req.query.authType : undefined,
      httpsOnly: req.query.httpsOnly === "true",
      corsYesOnly: req.query.corsYesOnly === "true",
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      enabled:
        req.query.enabled === "true" || req.query.enabled === "false"
          ? req.query.enabled
          : "all",
      executableOnly: req.query.executableOnly === "true",
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 30,
    });
    res.json(result);
  });

  // Single API details + masked credential metadata only
  router.get("/apis/:id", (req, res) => {
    const id = req.params.id;
    if (!isValidApiId(id)) {
      return res.status(400).json({ error: "Invalid API ID." });
    }
    const api = getApiById(id);
    if (!api) {
      return res.status(404).json({ error: "API entry not found." });
    }
    return res.json({
      api,
      credentialMeta: getCredentialMeta(id),
    });
  });

  // Categories list with aggregate counts
  router.get("/categories", (_req, res) => {
    res.json({ categories: getCategories() });
  });

  // Usage analytics & monitoring summary
  router.get("/analytics", (_req, res) => {
    res.json(getAnalyticsSummary());
  });

  // Admin: trigger immediate GitHub repository sync
  router.post("/sync", requireApiHubAdmin, async (_req, res) => {
    const result = await syncFromPublicApisRepo();
    res.status(result.ok ? 200 : 502).json(result);
  });

  // Admin: update API configuration or enable/disable toggle
  router.patch("/apis/:id", requireApiHubAdmin, (req, res) => {
    const id = req.params.id;
    if (!isValidApiId(id)) {
      return res.status(400).json({ error: "Invalid API ID." });
    }
    const updated = updateApi(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ error: "API entry not found." });
    }
    return res.json({ api: updated });
  });

  // Admin: delete API entry and its encrypted credentials
  router.delete("/apis/:id", requireApiHubAdmin, (req, res) => {
    const id = req.params.id;
    if (!isValidApiId(id)) {
      return res.status(400).json({ error: "Invalid API ID." });
    }
    const deleted = deleteApi(id);
    if (!deleted) {
      return res.status(404).json({ error: "API entry not found." });
    }
    return res.json({ deleted: true, id });
  });

  // Admin: save write-only encrypted credentials (returns ONLY masked metadata)
  router.put("/apis/:id/credentials", requireApiHubAdmin, (req, res) => {
    const id = req.params.id;
    if (!isValidApiId(id)) {
      return res.status(400).json({ error: "Invalid API ID." });
    }
    const api = getApiById(id);
    if (!api) {
      return res.status(404).json({ error: "API entry not found." });
    }
    const {
      apiKey,
      oauthToken,
      customHeaderName,
      customHeaderValue,
      queryParamName,
      authHeaderName,
    } = req.body || {};

    const meta = saveCredentials(id, {
      apiKey: typeof apiKey === "string" ? apiKey : undefined,
      oauthToken: typeof oauthToken === "string" ? oauthToken : undefined,
      customHeaderName: typeof customHeaderName === "string" ? customHeaderName : undefined,
      customHeaderValue: typeof customHeaderValue === "string" ? customHeaderValue : undefined,
      queryParamName: typeof queryParamName === "string" ? queryParamName : undefined,
      authHeaderName: typeof authHeaderName === "string" ? authHeaderName : undefined,
    });

    return res.json({ credentialMeta: meta });
  });

  // Admin: delete stored credentials
  router.delete("/apis/:id/credentials", requireApiHubAdmin, (req, res) => {
    const id = req.params.id;
    if (!isValidApiId(id)) {
      return res.status(400).json({ error: "Invalid API ID." });
    }
    deleteCredentials(id);
    return res.json({ credentialMeta: getCredentialMeta(id) });
  });

  // Live probe endpoint (public "No Auth" APIs may be tested by anyone; credentialed APIs require admin)
  router.post("/apis/:id/test", async (req, res) => {
    const id = req.params.id;
    if (!isValidApiId(id)) {
      return res.status(400).json({ error: "Invalid API ID." });
    }
    const api = getApiById(id);
    if (!api) {
      return res.status(404).json({ error: "API entry not found." });
    }
    const credMeta = getCredentialMeta(id);
    const usesSecrets =
      api.authType !== "No Auth" ||
      credMeta.hasApiKey ||
      credMeta.hasOAuthToken ||
      credMeta.hasCustomHeader;

    if (usesSecrets) {
      const isAdmin = await hasVerifiedAdminBearer(req);
      if (!isAdmin) {
        return res.status(403).json({
          error: "Admin sign-in is required to test APIs that use authentication credentials.",
        });
      }
    }

    const result = await testApiEntry(id);
    if (!result) {
      return res.status(404).json({ error: "API entry not found." });
    }
    return res.json({ result, api: getApiById(id) });
  });

  // Secure Gateway execution endpoint
  router.post("/execute", async (req, res) => {
    const { apiId, params, urlOverride, method, body } = req.body || {};
    if (!isValidApiId(apiId)) {
      return res.status(400).json({ error: "Valid apiId is required." });
    }
    const api = getApiById(apiId);
    if (!api) {
      return res.status(404).json({ error: "API entry not found." });
    }

    const credMeta = getCredentialMeta(apiId);
    const requiresAdmin =
      api.authType !== "No Auth" ||
      Boolean(urlOverride) ||
      credMeta.hasApiKey ||
      credMeta.hasOAuthToken ||
      credMeta.hasCustomHeader;

    if (requiresAdmin) {
      const isAdmin = await hasVerifiedAdminBearer(req);
      if (!isAdmin) {
        return res.status(403).json({
          error: "Admin sign-in is required to execute authenticated or custom-URL API calls.",
        });
      }
    }

    const clientKey = req.ip || "anon";
    const result = await executeApiRequest({
      apiId,
      source: "gateway",
      params: params && typeof params === "object" ? params : undefined,
      urlOverride: typeof urlOverride === "string" ? urlOverride : undefined,
      methodOverride: method === "POST" ? "POST" : "GET",
      body,
      clientKey,
    });

    return res.status(result.ok ? 200 : result.httpStatus || 502).json(result);
  });

  // Admin: update global Hub configuration
  router.patch("/config", requireApiHubAdmin, (req, res) => {
    const updated = updateConfig(req.body || {});
    reschedulePeriodicSync();
    return res.json({ config: updated });
  });

  return router;
}
