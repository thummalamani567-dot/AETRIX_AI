import fs from "fs";
import path from "path";
import crypto from "crypto";
import type {
  ApiCategory,
  ApiCredentialMeta,
  ApiEntry,
  ApiHubConfig,
  ApiUsageLog,
  StoredCredentialRecord,
} from "./types.js";
import { PUBLIC_APIS_REPO_URL } from "./types.js";
import { decryptSecret, encryptSecret, maskSecretHint } from "./security.js";

const SEED_DATA_DIR = path.resolve(process.cwd(), "data", "api-hub");
const TMP_DATA_DIR = path.join("/tmp", "aetrix-api-hub");
let activeDataDir = SEED_DATA_DIR;

function getReadPath(filename: string): string {
  const activePath = path.join(activeDataDir, filename);
  if (fs.existsSync(activePath)) return activePath;
  const seedPath = path.join(SEED_DATA_DIR, filename);
  if (fs.existsSync(seedPath)) return seedPath;
  return activePath;
}

const APIS_FILE = "apis.json";
const CONFIG_FILE = "config.json";
const LOGS_FILE = "logs.json";
const CREDS_FILE = "credentials.enc.json";

const MAX_LOGS = 1000;

export const DEFAULT_CONFIG: ApiHubConfig = {
  defaultTimeoutMs: 7000,
  defaultRateLimitPerMin: 30,
  defaultCacheTtlSeconds: 120,
  autoSyncEnabled: true,
  syncIntervalHours: 24,
  aiToolRoutingEnabled: true,
  lastSyncCount: 0,
  lastSyncStatus: "never",
  sourceRepoUrl: PUBLIC_APIS_REPO_URL,
};

let apisCache: ApiEntry[] | null = null;
let configCache: ApiHubConfig | null = null;
let logsCache: ApiUsageLog[] | null = null;
let credsCache: Record<string, StoredCredentialRecord> | null = null;

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function atomicWriteJson(filename: string, data: unknown): void {
  const payload = JSON.stringify(data, null, 2);
  try {
    ensureDir(activeDataDir);
    const targetPath = path.join(activeDataDir, filename);
    const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, payload, "utf8");
    fs.renameSync(tmpPath, targetPath);
  } catch (err: any) {
    if (activeDataDir !== TMP_DATA_DIR) {
      try {
        activeDataDir = TMP_DATA_DIR;
        ensureDir(activeDataDir);
        const fallbackPath = path.join(activeDataDir, filename);
        const tmpPath = `${fallbackPath}.${process.pid}.${Date.now()}.tmp`;
        fs.writeFileSync(tmpPath, payload, "utf8");
        fs.renameSync(tmpPath, fallbackPath);
        return;
      } catch (tmpErr) {
        console.warn(`[API Hub] Persistence unavailable for ${filename}:`, tmpErr);
        return;
      }
    }
    console.warn(`[API Hub] Failed to persist ${filename}:`, err);
  }
}

function readJsonSafe<T>(filename: string, fallback: T): T {
  try {
    const filePath = getReadPath(filename);
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn(`[API Hub] Failed to read ${filename}:`, err);
    return fallback;
  }
}

export function slugifyCategory(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "general"
  );
}

export function buildApiId(name: string, baseUrl: string, categoryId: string): string {
  const hash = crypto
    .createHash("sha256")
    .update(`${categoryId}|${name.toLowerCase().trim()}|${baseUrl.toLowerCase().trim()}`)
    .digest("hex")
    .slice(0, 10);
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${slug || "api"}-${hash}`;
}

export function loadApis(): ApiEntry[] {
  if (!apisCache) {
    const loaded = readJsonSafe<ApiEntry[]>(APIS_FILE, []);
    apisCache = Array.isArray(loaded) ? loaded : [];
  }
  return apisCache;
}

function saveApis(list: ApiEntry[]): void {
  apisCache = list;
  atomicWriteJson(APIS_FILE, list);
}

export function getConfig(): ApiHubConfig {
  if (!configCache) {
    const loaded = readJsonSafe<Partial<ApiHubConfig>>(CONFIG_FILE, {});
    configCache = {
      ...DEFAULT_CONFIG,
      ...loaded,
      sourceRepoUrl: PUBLIC_APIS_REPO_URL,
    };
  }
  return configCache;
}

export function updateConfig(patch: Partial<ApiHubConfig>): ApiHubConfig {
  const current = getConfig();
  const next: ApiHubConfig = {
    ...current,
    defaultTimeoutMs:
      typeof patch.defaultTimeoutMs === "number"
        ? Math.max(1000, Math.min(30000, Math.round(patch.defaultTimeoutMs)))
        : current.defaultTimeoutMs,
    defaultRateLimitPerMin:
      typeof patch.defaultRateLimitPerMin === "number"
        ? Math.max(1, Math.min(600, Math.round(patch.defaultRateLimitPerMin)))
        : current.defaultRateLimitPerMin,
    defaultCacheTtlSeconds:
      typeof patch.defaultCacheTtlSeconds === "number"
        ? Math.max(0, Math.min(3600, Math.round(patch.defaultCacheTtlSeconds)))
        : current.defaultCacheTtlSeconds,
    autoSyncEnabled:
      typeof patch.autoSyncEnabled === "boolean"
        ? patch.autoSyncEnabled
        : current.autoSyncEnabled,
    syncIntervalHours:
      typeof patch.syncIntervalHours === "number"
        ? Math.max(1, Math.min(168, Math.round(patch.syncIntervalHours)))
        : current.syncIntervalHours,
    aiToolRoutingEnabled:
      typeof patch.aiToolRoutingEnabled === "boolean"
        ? patch.aiToolRoutingEnabled
        : current.aiToolRoutingEnabled,
    lastSyncedAt: patch.lastSyncedAt ?? current.lastSyncedAt,
    lastSyncCount:
      typeof patch.lastSyncCount === "number" ? patch.lastSyncCount : current.lastSyncCount,
    lastSyncStatus: patch.lastSyncStatus ?? current.lastSyncStatus,
    lastSyncError:
      patch.lastSyncError !== undefined ? patch.lastSyncError : current.lastSyncError,
    sourceRepoUrl: PUBLIC_APIS_REPO_URL,
  };
  configCache = next;
  atomicWriteJson(CONFIG_FILE, next);
  return next;
}

function loadLogs(): ApiUsageLog[] {
  if (!logsCache) {
    const loaded = readJsonSafe<ApiUsageLog[]>(LOGS_FILE, []);
    logsCache = Array.isArray(loaded) ? loaded : [];
  }
  return logsCache;
}

export function appendUsageLog(entry: Omit<ApiUsageLog, "id" | "requestedAt" | "requestedAtMs">): ApiUsageLog {
  const now = Date.now();
  const log: ApiUsageLog = {
    ...entry,
    id: `log_${now}_${crypto.randomBytes(3).toString("hex")}`,
    requestedAt: new Date(now).toISOString(),
    requestedAtMs: now,
  };
  const current = loadLogs();
  const next = [log, ...current].slice(0, MAX_LOGS);
  logsCache = next;
  atomicWriteJson(LOGS_FILE, next);
  return log;
}

export function getRecentLogs(limitCount = 60): ApiUsageLog[] {
  return loadLogs().slice(0, Math.max(1, Math.min(200, limitCount)));
}

function loadCreds(): Record<string, StoredCredentialRecord> {
  if (!credsCache) {
    const loaded = readJsonSafe<Record<string, StoredCredentialRecord>>(CREDS_FILE, {});
    credsCache = loaded && typeof loaded === "object" ? loaded : {};
  }
  return credsCache;
}

function saveCreds(record: Record<string, StoredCredentialRecord>): void {
  credsCache = record;
  atomicWriteJson(CREDS_FILE, record);
}

export function getCredentialMeta(apiId: string): ApiCredentialMeta {
  const rec = loadCreds()[apiId];
  if (!rec) {
    return {
      apiId,
      hasApiKey: false,
      hasOAuthToken: false,
      hasCustomHeader: false,
    };
  }
  return {
    apiId,
    hasApiKey: Boolean(rec.apiKeyEnc),
    apiKeyHint: rec.apiKeyHint,
    hasOAuthToken: Boolean(rec.oauthTokenEnc),
    oauthHint: rec.oauthHint,
    hasCustomHeader: Boolean(rec.customHeaderName && rec.customHeaderValEnc),
    customHeaderName: rec.customHeaderName,
    queryParamName: rec.queryParamName,
    authHeaderName: rec.authHeaderName,
    updatedAt: rec.updatedAt,
  };
}

export function getDecryptedCredentials(apiId: string): {
  apiKey?: string;
  oauthToken?: string;
  customHeaderName?: string;
  customHeaderValue?: string;
  queryParamName?: string;
  authHeaderName?: string;
} {
  const rec = loadCreds()[apiId];
  if (!rec) return {};
  return {
    apiKey: rec.apiKeyEnc ? decryptSecret(rec.apiKeyEnc) || undefined : undefined,
    oauthToken: rec.oauthTokenEnc ? decryptSecret(rec.oauthTokenEnc) || undefined : undefined,
    customHeaderName: rec.customHeaderName,
    customHeaderValue: rec.customHeaderValEnc
      ? decryptSecret(rec.customHeaderValEnc) || undefined
      : undefined,
    queryParamName: rec.queryParamName,
    authHeaderName: rec.authHeaderName,
  };
}

export function saveCredentials(
  apiId: string,
  input: {
    apiKey?: string;
    oauthToken?: string;
    customHeaderName?: string;
    customHeaderValue?: string;
    queryParamName?: string;
    authHeaderName?: string;
  }
): ApiCredentialMeta {
  const all = { ...loadCreds() };
  const existing = all[apiId] || { apiId, updatedAt: new Date().toISOString() };
  const updated: StoredCredentialRecord = {
    ...existing,
    apiId,
    updatedAt: new Date().toISOString(),
  };

  if (typeof input.apiKey === "string" && input.apiKey.trim()) {
    const trimmed = input.apiKey.trim();
    updated.apiKeyEnc = encryptSecret(trimmed);
    updated.apiKeyHint = maskSecretHint(trimmed);
  }
  if (typeof input.oauthToken === "string" && input.oauthToken.trim()) {
    const trimmed = input.oauthToken.trim();
    updated.oauthTokenEnc = encryptSecret(trimmed);
    updated.oauthHint = maskSecretHint(trimmed);
  }
  if (typeof input.customHeaderName === "string") {
    updated.customHeaderName = input.customHeaderName.trim().slice(0, 64) || undefined;
  }
  if (typeof input.customHeaderValue === "string" && input.customHeaderValue.trim()) {
    updated.customHeaderValEnc = encryptSecret(input.customHeaderValue.trim());
  }
  if (typeof input.queryParamName === "string") {
    updated.queryParamName = input.queryParamName.trim().slice(0, 64) || undefined;
  }
  if (typeof input.authHeaderName === "string") {
    updated.authHeaderName = input.authHeaderName.trim().slice(0, 64) || undefined;
  }

  all[apiId] = updated;
  saveCreds(all);
  return getCredentialMeta(apiId);
}

export function deleteCredentials(apiId: string): void {
  const all = { ...loadCreds() };
  if (all[apiId]) {
    delete all[apiId];
    saveCreds(all);
  }
}

export function getApiById(apiId: string): ApiEntry | undefined {
  return loadApis().find((a) => a.id === apiId);
}

export function getCategories(): ApiCategory[] {
  const apis = loadApis();
  const map = new Map<string, ApiCategory>();
  const nowIso = new Date().toISOString();

  for (const api of apis) {
    let cat = map.get(api.categoryId);
    if (!cat) {
      cat = {
        id: api.categoryId,
        name: api.category,
        totalCount: 0,
        enabledCount: 0,
        activeCount: 0,
        offlineCount: 0,
        updatedAt: api.updatedAt || nowIso,
      };
      map.set(api.categoryId, cat);
    }
    cat.totalCount += 1;
    if (api.enabled) cat.enabledCount += 1;
    if (api.status === "active") cat.activeCount += 1;
    if (api.status === "offline") cat.offlineCount += 1;
    if (api.updatedAt && api.updatedAt > cat.updatedAt) {
      cat.updatedAt = api.updatedAt;
    }
  }

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export interface ApiQueryOptions {
  search?: string;
  categoryId?: string;
  authType?: string;
  httpsOnly?: boolean;
  corsYesOnly?: boolean;
  status?: string;
  enabled?: "all" | "true" | "false";
  executableOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export function queryApis(opts: ApiQueryOptions): {
  items: ApiEntry[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
} {
  let list = loadApis();

  if (opts.categoryId && opts.categoryId !== "all") {
    list = list.filter((a) => a.categoryId === opts.categoryId);
  }
  if (opts.authType && opts.authType !== "all") {
    list = list.filter((a) => a.authType === opts.authType);
  }
  if (opts.httpsOnly) {
    list = list.filter((a) => a.httpsSupport);
  }
  if (opts.corsYesOnly) {
    list = list.filter((a) => a.corsSupport === "Yes");
  }
  if (opts.status && opts.status !== "all") {
    list = list.filter((a) => a.status === opts.status);
  }
  if (opts.enabled === "true") {
    list = list.filter((a) => a.enabled);
  } else if (opts.enabled === "false") {
    list = list.filter((a) => !a.enabled);
  }
  if (opts.executableOnly) {
    list = list.filter((a) => Boolean(a.executionTemplate || a.testEndpoint));
  }
  if (opts.search && opts.search.trim()) {
    const term = opts.search.trim().toLowerCase();
    list = list.filter(
      (a) =>
        a.name.toLowerCase().includes(term) ||
        a.description.toLowerCase().includes(term) ||
        a.category.toLowerCase().includes(term) ||
        a.tags.some((t) => t.toLowerCase().includes(term))
    );
  }

  // Sort: enabled first, then verified/active, then executable templates, then alphabetical
  list = [...list].sort((a, b) => {
    if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
    const statusRank = (s: ApiEntry["status"]) =>
      s === "active" ? 0 : s === "degraded" ? 1 : s === "untested" ? 2 : s === "offline" ? 3 : 4;
    const rankDiff = statusRank(a.status) - statusRank(b.status);
    if (rankDiff !== 0) return rankDiff;
    const aExec = Boolean(a.executionTemplate);
    const bExec = Boolean(b.executionTemplate);
    if (aExec !== bExec) return aExec ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  const pageSize = Math.max(10, Math.min(100, opts.pageSize || 30));
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.max(1, Math.min(totalPages, opts.page || 1));
  const start = (page - 1) * pageSize;

  return {
    items: list.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function upsertApisFromSync(incoming: ApiEntry[]): {
  total: number;
  added: number;
  updated: number;
} {
  const existingList = loadApis();
  const byId = new Map(existingList.map((a) => [a.id, a]));
  let added = 0;
  let updated = 0;

  for (const item of incoming) {
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
      added += 1;
    } else {
      // Preserve admin configuration, verification state, and test history
      byId.set(item.id, {
        ...item,
        enabled: prev.enabled,
        status: prev.status,
        isVerified: prev.isVerified,
        requestMethod: prev.requestMethod,
        testEndpoint: prev.testEndpoint || item.testEndpoint,
        executionTemplate: prev.executionTemplate || item.executionTemplate,
        authHeaderName: prev.authHeaderName || item.authHeaderName,
        queryParamName: prev.queryParamName || item.queryParamName,
        timeoutMs: prev.timeoutMs,
        rateLimitPerMin: prev.rateLimitPerMin,
        cacheTtlSeconds: prev.cacheTtlSeconds,
        pricingStatus: prev.pricingStatus !== "unknown" ? prev.pricingStatus : item.pricingStatus,
        lastTestedAt: prev.lastTestedAt,
        lastLatencyMs: prev.lastLatencyMs,
        lastHttpStatus: prev.lastHttpStatus,
        lastError: prev.lastError,
        notes: prev.notes,
        updatedAt: prev.updatedAt,
        updatedAtMs: prev.updatedAtMs,
      });
      updated += 1;
    }
  }

  const merged = Array.from(byId.values());
  saveApis(merged);
  return { total: merged.length, added, updated };
}

export function updateApi(apiId: string, patch: Partial<ApiEntry>): ApiEntry | null {
  const list = [...loadApis()];
  const idx = list.findIndex((a) => a.id === apiId);
  if (idx === -1) return null;

  const current = list[idx];
  const now = Date.now();
  const next: ApiEntry = {
    ...current,
    enabled: typeof patch.enabled === "boolean" ? patch.enabled : current.enabled,
    status: patch.status ?? current.status,
    isVerified: typeof patch.isVerified === "boolean" ? patch.isVerified : current.isVerified,
    pricingStatus: patch.pricingStatus ?? current.pricingStatus,
    requestMethod: patch.requestMethod ?? current.requestMethod,
    testEndpoint:
      patch.testEndpoint !== undefined
        ? patch.testEndpoint.trim() || undefined
        : current.testEndpoint,
    executionTemplate:
      patch.executionTemplate !== undefined
        ? patch.executionTemplate.trim() || undefined
        : current.executionTemplate,
    authHeaderName:
      patch.authHeaderName !== undefined
        ? patch.authHeaderName.trim() || undefined
        : current.authHeaderName,
    queryParamName:
      patch.queryParamName !== undefined
        ? patch.queryParamName.trim() || undefined
        : current.queryParamName,
    timeoutMs:
      typeof patch.timeoutMs === "number"
        ? Math.max(1000, Math.min(30000, Math.round(patch.timeoutMs)))
        : current.timeoutMs,
    rateLimitPerMin:
      typeof patch.rateLimitPerMin === "number"
        ? Math.max(1, Math.min(600, Math.round(patch.rateLimitPerMin)))
        : current.rateLimitPerMin,
    cacheTtlSeconds:
      typeof patch.cacheTtlSeconds === "number"
        ? Math.max(0, Math.min(3600, Math.round(patch.cacheTtlSeconds)))
        : current.cacheTtlSeconds,
    lastTestedAt: patch.lastTestedAt ?? current.lastTestedAt,
    lastLatencyMs: patch.lastLatencyMs ?? current.lastLatencyMs,
    lastHttpStatus: patch.lastHttpStatus ?? current.lastHttpStatus,
    lastError: patch.lastError !== undefined ? patch.lastError : current.lastError,
    notes:
      patch.notes !== undefined ? String(patch.notes).slice(0, 1000) : current.notes,
    updatedAt: new Date(now).toISOString(),
    updatedAtMs: now,
  };

  // Sync status label when toggled manually off/on
  if (typeof patch.enabled === "boolean" && patch.status === undefined) {
    if (!patch.enabled) {
      next.status = "disabled";
    } else if (next.status === "disabled") {
      next.status = next.lastTestedAt
        ? next.isVerified
          ? "active"
          : "offline"
        : "untested";
    }
  }

  list[idx] = next;
  saveApis(list);
  return next;
}

export function deleteApi(apiId: string): boolean {
  const list = loadApis();
  const next = list.filter((a) => a.id !== apiId);
  if (next.length === list.length) return false;
  saveApis(next);
  deleteCredentials(apiId);
  return true;
}

export function getAnalyticsSummary() {
  const apis = loadApis();
  const categories = getCategories();
  const logs = loadLogs();

  let enabledCount = 0;
  let testedCount = 0;
  let activeCount = 0;
  let degradedCount = 0;
  let offlineCount = 0;
  let untestedCount = 0;
  let disabledCount = 0;

  for (const api of apis) {
    if (api.enabled) enabledCount += 1;
    if (api.lastTestedAt) testedCount += 1;
    if (api.status === "active") activeCount += 1;
    else if (api.status === "degraded") degradedCount += 1;
    else if (api.status === "offline") offlineCount += 1;
    else if (api.status === "disabled") disabledCount += 1;
    else untestedCount += 1;
  }

  const totalRequests = logs.length;
  const successCount = logs.filter((l) => l.status === "success").length;
  const errorCount = totalRequests - successCount;
  const cacheHits = logs.filter((l) => l.cacheHit).length;
  const latencySum = logs.reduce((acc, l) => acc + (l.latencyMs || 0), 0);

  const byApi = new Map<
    string,
    { apiId: string; apiName: string; category: string; requests: number; success: number; latencySum: number }
  >();
  const byCategoryRequests = new Map<string, number>();

  for (const log of logs) {
    const agg = byApi.get(log.apiId) || {
      apiId: log.apiId,
      apiName: log.apiName,
      category: log.category,
      requests: 0,
      success: 0,
      latencySum: 0,
    };
    agg.requests += 1;
    if (log.status === "success") agg.success += 1;
    agg.latencySum += log.latencyMs || 0;
    byApi.set(log.apiId, agg);

    byCategoryRequests.set(
      log.category,
      (byCategoryRequests.get(log.category) || 0) + 1
    );
  }

  const topApis = Array.from(byApi.values())
    .sort((a, b) => b.requests - a.requests)
    .slice(0, 8)
    .map((entry) => ({
      apiId: entry.apiId,
      apiName: entry.apiName,
      category: entry.category,
      requests: entry.requests,
      successRate: entry.requests > 0 ? Math.round((entry.success / entry.requests) * 100) : 0,
      avgLatencyMs: entry.requests > 0 ? Math.round(entry.latencySum / entry.requests) : 0,
    }));

  const categoryUsage = categories
    .map((c) => ({
      category: c.name,
      requests: byCategoryRequests.get(c.name) || 0,
      apiCount: c.totalCount,
    }))
    .sort((a, b) => (b.requests !== a.requests ? b.requests - a.requests : b.apiCount - a.apiCount))
    .slice(0, 10);

  return {
    totalApis: apis.length,
    totalCategories: categories.length,
    enabledCount,
    testedCount,
    activeCount,
    degradedCount,
    offlineCount,
    untestedCount,
    disabledCount,
    totalRequests,
    successCount,
    errorCount,
    successRate: totalRequests > 0 ? Math.round((successCount / totalRequests) * 100) : 0,
    avgLatencyMs: totalRequests > 0 ? Math.round(latencySum / totalRequests) : 0,
    cacheHitRate: totalRequests > 0 ? Math.round((cacheHits / totalRequests) * 100) : 0,
    topApis,
    categoryUsage,
    recentLogs: logs.slice(0, 35),
  };
}
