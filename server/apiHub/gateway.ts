import type { ApiEntry, ApiIntegrationStatus } from "./types.js";
import {
  appendUsageLog,
  getApiById,
  getConfig,
  getDecryptedCredentials,
  updateApi,
} from "./registryStore.js";
import { checkRateLimit, validateOutboundUrl } from "./security.js";

const MAX_RESPONSE_BYTES = 256 * 1024; // 256 KB safety cap
const MAX_CACHE_ENTRIES = 250;
const MAX_REDIRECTS = 2;

interface CacheItem {
  expiresAt: number;
  status: number;
  contentType: string;
  bodyText: string;
}

const responseCache = new Map<string, CacheItem>();

function pruneCache(): void {
  const now = Date.now();
  for (const [key, item] of responseCache.entries()) {
    if (item.expiresAt <= now) {
      responseCache.delete(key);
    }
  }
  while (responseCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (!oldestKey) break;
    responseCache.delete(oldestKey);
  }
}

function interpolateTemplate(
  template: string,
  params?: Record<string, string | number>
): string {
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    const value = params[key];
    return value !== undefined && value !== null ? encodeURIComponent(String(value)) : "";
  });
}

async function readBodyWithLimit(resp: Response, limitBytes: number): Promise<string> {
  if (!resp.body) {
    const text = await resp.text();
    return text.slice(0, limitBytes);
  }
  const reader = resp.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > limitBytes) {
          chunks.push(value.subarray(0, Math.max(0, limitBytes - (total - value.byteLength))));
          await reader.cancel().catch(() => {});
          break;
        }
        chunks.push(value);
      }
    }
  } catch {
    // Return partial content gracefully if stream cuts off
  }

  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString("utf8");
}

function injectCredentials(
  urlObj: URL,
  headers: Record<string, string>,
  api: ApiEntry
): { missingRequiredAuth: boolean } {
  const creds = getDecryptedCredentials(api.id);
  const queryParamName = creds.queryParamName || api.queryParamName;
  const authHeaderName = creds.authHeaderName || api.authHeaderName;

  if (creds.oauthToken) {
    headers["Authorization"] = `Bearer ${creds.oauthToken}`;
  } else if (creds.apiKey) {
    if (queryParamName) {
      urlObj.searchParams.set(queryParamName, creds.apiKey);
    } else if (authHeaderName) {
      headers[authHeaderName] = creds.apiKey;
    } else if (api.authType === "X-Mashape-Key") {
      headers["X-Mashape-Key"] = creds.apiKey;
    } else {
      headers["X-API-Key"] = creds.apiKey;
    }
  }

  if (creds.customHeaderName && creds.customHeaderValue) {
    headers[creds.customHeaderName] = creds.customHeaderValue;
  }

  const requiresAuth =
    api.authType === "apiKey" ||
    api.authType === "OAuth" ||
    api.authType === "X-Mashape-Key";
  const hasAnySecret = Boolean(creds.apiKey || creds.oauthToken || creds.customHeaderValue);

  return {
    missingRequiredAuth: requiresAuth && !hasAnySecret,
  };
}

async function fetchWithSafeRedirects(
  initialUrl: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  let currentUrl = initialUrl;
  let hops = 0;

  while (true) {
    const check = await validateOutboundUrl(currentUrl);
    if (!check.ok || !check.url) {
      throw new Error(`BLOCKED_URL:${check.reason || "Destination URL is not permitted."}`);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const resp = await fetch(check.url.toString(), {
        ...init,
        redirect: "manual",
        signal: controller.signal,
      });

      if (
        resp.status >= 300 &&
        resp.status < 400 &&
        resp.headers.get("location") &&
        hops < MAX_REDIRECTS
      ) {
        const location = resp.headers.get("location")!;
        const nextUrl = new URL(location, check.url.toString()).toString();
        hops += 1;
        currentUrl = nextUrl;
        continue;
      }

      return resp;
    } finally {
      clearTimeout(timer);
    }
  }
}

export interface GatewayExecutionResult {
  ok: boolean;
  apiId: string;
  apiName: string;
  httpStatus?: number;
  latencyMs: number;
  cacheHit: boolean;
  url: string;
  contentType: string;
  bodyText: string;
  data?: any;
  error?: string;
}

export async function executeApiRequest(options: {
  apiId: string;
  source: "gateway" | "test" | "chat_tool";
  urlOverride?: string;
  params?: Record<string, string | number>;
  methodOverride?: "GET" | "POST";
  body?: unknown;
  bypassCache?: boolean;
  timeoutOverrideMs?: number;
  clientKey?: string;
  allowDisabledForTest?: boolean;
}): Promise<GatewayExecutionResult> {
  const startedAt = Date.now();
  const api = getApiById(options.apiId);
  const cfg = getConfig();

  if (!api) {
    return {
      ok: false,
      apiId: options.apiId,
      apiName: "Unknown API",
      latencyMs: 0,
      cacheHit: false,
      url: "",
      contentType: "",
      bodyText: "",
      error: "API entry not found in registry.",
    };
  }

  if (!api.enabled && !options.allowDisabledForTest) {
    appendUsageLog({
      apiId: api.id,
      apiName: api.name,
      category: api.category,
      status: "blocked",
      latencyMs: 0,
      cacheHit: false,
      source: options.source,
      errorMessage: "API integration is currently disabled.",
    });
    return {
      ok: false,
      apiId: api.id,
      apiName: api.name,
      latencyMs: 0,
      cacheHit: false,
      url: api.baseUrl,
      contentType: "",
      bodyText: "",
      error: `${api.name} is currently disabled by the administrator.`,
    };
  }

  const rawTargetUrl =
    options.urlOverride?.trim() ||
    (options.params && api.executionTemplate
      ? interpolateTemplate(api.executionTemplate, options.params)
      : api.testEndpoint || api.executionTemplate || api.baseUrl);

  const check = await validateOutboundUrl(rawTargetUrl);
  if (!check.ok || !check.url) {
    const reason = check.reason || "Blocked destination URL.";
    appendUsageLog({
      apiId: api.id,
      apiName: api.name,
      category: api.category,
      status: "blocked",
      latencyMs: Date.now() - startedAt,
      cacheHit: false,
      source: options.source,
      errorMessage: reason,
    });
    return {
      ok: false,
      apiId: api.id,
      apiName: api.name,
      latencyMs: Date.now() - startedAt,
      cacheHit: false,
      url: rawTargetUrl,
      contentType: "",
      bodyText: "",
      error: reason,
    };
  }

  // Enforce per-API rate limit (and per client key if provided)
  const limitKey = `${api.id}:${options.clientKey || "global"}`;
  const rate = checkRateLimit(limitKey, api.rateLimitPerMin || cfg.defaultRateLimitPerMin);
  if (!rate.allowed) {
    appendUsageLog({
      apiId: api.id,
      apiName: api.name,
      category: api.category,
      status: "rate_limited",
      latencyMs: Date.now() - startedAt,
      cacheHit: false,
      source: options.source,
      errorMessage: `Rate limit exceeded. Retry in ${rate.retryAfterSec}s.`,
    });
    return {
      ok: false,
      apiId: api.id,
      apiName: api.name,
      httpStatus: 429,
      latencyMs: Date.now() - startedAt,
      cacheHit: false,
      url: check.url.toString(),
      contentType: "",
      bodyText: "",
      error: `Rate limit reached for ${api.name}. Please retry in ${rate.retryAfterSec}s.`,
    };
  }

  const method = options.methodOverride || api.requestMethod || "GET";
  const headers: Record<string, string> = {
    Accept: "application/json, text/plain;q=0.9, */*;q=0.5",
    "User-Agent": "AetrixAI-ApiGateway/1.0",
  };
  const { missingRequiredAuth } = injectCredentials(check.url, headers, api);

  const sanitizedUrl = check.url.origin + check.url.pathname;
  const cacheKey = `${method}:${check.url.toString()}`;
  const cacheTtlMs = (api.cacheTtlSeconds ?? cfg.defaultCacheTtlSeconds) * 1000;

  if (method === "GET" && !options.bypassCache && cacheTtlMs > 0) {
    const cached = responseCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      let parsedData: any = undefined;
      if (cached.contentType.includes("json")) {
        try {
          parsedData = JSON.parse(cached.bodyText);
        } catch {
          // ignore
        }
      }
      const latencyMs = Date.now() - startedAt;
      appendUsageLog({
        apiId: api.id,
        apiName: api.name,
        category: api.category,
        status: "success",
        httpStatus: cached.status,
        latencyMs,
        cacheHit: true,
        source: options.source,
      });
      return {
        ok: true,
        apiId: api.id,
        apiName: api.name,
        httpStatus: cached.status,
        latencyMs,
        cacheHit: true,
        url: sanitizedUrl,
        contentType: cached.contentType,
        bodyText: cached.bodyText,
        data: parsedData,
      };
    }
  }

  const fetchInit: RequestInit = { method, headers };
  if (method === "POST" && options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    fetchInit.body = JSON.stringify(options.body);
  }

  const timeoutMs = Math.max(
    1000,
    Math.min(30000, options.timeoutOverrideMs || api.timeoutMs || cfg.defaultTimeoutMs)
  );

  let lastErr: any = null;
  let resp: Response | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      resp = await fetchWithSafeRedirects(check.url.toString(), fetchInit, timeoutMs);
      if ((resp.status === 502 || resp.status === 503) && attempt === 0) {
        await new Promise((r) => setTimeout(r, 220));
        continue;
      }
      break;
    } catch (err: any) {
      lastErr = err;
      const msg = String(err?.message || "");
      if (msg.startsWith("BLOCKED_URL:")) break;
      if (attempt === 0 && !msg.toLowerCase().includes("abort")) {
        await new Promise((r) => setTimeout(r, 180));
        continue;
      }
    }
  }

  const latencyMs = Date.now() - startedAt;

  if (!resp) {
    const isTimeout =
      lastErr?.name === "AbortError" ||
      String(lastErr?.message || "").toLowerCase().includes("abort") ||
      String(lastErr?.message || "").toLowerCase().includes("timeout");
    const isBlocked = String(lastErr?.message || "").startsWith("BLOCKED_URL:");
    const errMsg = isBlocked
      ? String(lastErr.message).slice("BLOCKED_URL:".length)
      : isTimeout
        ? `Timed out after ${timeoutMs}ms.`
        : lastErr?.message || "Network error reaching API host.";

    appendUsageLog({
      apiId: api.id,
      apiName: api.name,
      category: api.category,
      status: isBlocked ? "blocked" : isTimeout ? "timeout" : "error",
      latencyMs,
      cacheHit: false,
      source: options.source,
      errorMessage: errMsg.slice(0, 220),
    });

    return {
      ok: false,
      apiId: api.id,
      apiName: api.name,
      latencyMs,
      cacheHit: false,
      url: sanitizedUrl,
      contentType: "",
      bodyText: "",
      error: errMsg,
    };
  }

  const contentType = resp.headers.get("content-type") || "text/plain";
  const bodyText = await readBodyWithLimit(resp, MAX_RESPONSE_BYTES);
  let parsedData: any = undefined;
  if (contentType.includes("json") || bodyText.trim().startsWith("{") || bodyText.trim().startsWith("[")) {
    try {
      parsedData = JSON.parse(bodyText);
    } catch {
      // non-JSON response
    }
  }

  const ok = resp.ok;
  if (ok && method === "GET" && cacheTtlMs > 0) {
    pruneCache();
    responseCache.set(cacheKey, {
      expiresAt: Date.now() + cacheTtlMs,
      status: resp.status,
      contentType,
      bodyText,
    });
  }

  const errNote = ok
    ? undefined
    : missingRequiredAuth && (resp.status === 401 || resp.status === 403)
      ? `HTTP ${resp.status}: Authentication required. Add API key or OAuth credentials in Credentials tab.`
      : `HTTP ${resp.status} ${resp.statusText || ""}`.trim();

  appendUsageLog({
    apiId: api.id,
    apiName: api.name,
    category: api.category,
    status: ok ? "success" : "error",
    httpStatus: resp.status,
    latencyMs,
    cacheHit: false,
    source: options.source,
    errorMessage: errNote,
  });

  return {
    ok,
    apiId: api.id,
    apiName: api.name,
    httpStatus: resp.status,
    latencyMs,
    cacheHit: false,
    url: sanitizedUrl,
    contentType,
    bodyText,
    data: parsedData,
    error: errNote,
  };
}

export async function testApiEntry(apiId: string) {
  const api = getApiById(apiId);
  if (!api) {
    return null;
  }

  const exec = await executeApiRequest({
    apiId,
    source: "test",
    bypassCache: true,
    allowDisabledForTest: true,
    timeoutOverrideMs: Math.min(api.timeoutMs || 7000, 10000),
  });

  const testedAt = new Date().toISOString();
  let nextStatus: ApiIntegrationStatus = "offline";
  let isVerified = false;

  if (exec.ok) {
    nextStatus = exec.latencyMs > 3000 ? "degraded" : "active";
    isVerified = true;
  } else if (exec.httpStatus && (exec.httpStatus === 401 || exec.httpStatus === 403)) {
    nextStatus = "degraded";
  } else if (!api.enabled) {
    nextStatus = "disabled";
  }

  updateApi(apiId, {
    status: api.enabled ? nextStatus : "disabled",
    isVerified,
    lastTestedAt: testedAt,
    lastLatencyMs: exec.latencyMs,
    lastHttpStatus: exec.httpStatus,
    lastError: exec.error || "",
  });

  return {
    ok: exec.ok,
    apiId: api.id,
    status: api.enabled ? nextStatus : "disabled",
    httpStatus: exec.httpStatus,
    latencyMs: exec.latencyMs,
    cacheHit: exec.cacheHit,
    testedUrl: exec.url,
    preview: exec.bodyText.slice(0, 1200),
    error: exec.error,
    testedAt,
  };
}
