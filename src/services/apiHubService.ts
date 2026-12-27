import { auth as fbAuth } from "../firebase";
import { extractApiError, sanitizeUserError } from "../utils/safeFetchJson";
import type {
  ApiAnalyticsSummary,
  ApiCategory,
  ApiCredentialMeta,
  ApiEntry,
  ApiHubConfig,
  ApiTestResult,
} from "../types/apiHub";

export interface ApiOverviewResponse {
  config: ApiHubConfig;
  summary: {
    totalApis: number;
    totalCategories: number;
    enabledCount: number;
    testedCount: number;
    activeCount: number;
    degradedCount: number;
    offlineCount: number;
    untestedCount: number;
    disabledCount: number;
    totalRequests: number;
    successRate: number;
    avgLatencyMs: number;
    cacheHitRate: number;
  };
  topCategories: ApiCategory[];
}

export interface ApiCatalogResponse {
  items: ApiEntry[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiDetailResponse {
  api: ApiEntry;
  credentialMeta: ApiCredentialMeta;
}

export interface ApiSyncResponse {
  ok: boolean;
  total: number;
  added: number;
  updated: number;
  syncedAt: string;
  error?: string;
}

async function getAuthHeaders(includeJson = true): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (includeJson) headers["Content-Type"] = "application/json";
  try {
    const user = fbAuth.currentUser;
    if (user) {
      const token = await user.getIdToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;
    }
  } catch {
    // Non-admin or offline user continues without Bearer header
  }
  return headers;
}

async function parseJsonOrThrow<T>(resp: Response): Promise<T> {
  const text = await resp.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!resp.ok) {
    const friendly = extractApiError(
      resp,
      data,
      text,
      "This service is temporarily unavailable."
    );
    console.warn("[API Hub] Request failed:", {
      url: resp.url,
      status: resp.status,
      detail: text.slice(0, 300),
    });
    throw new Error(sanitizeUserError(friendly, "This service is temporarily unavailable."));
  }
  if (data === null) {
    console.warn("[API Hub] Unexpected non-JSON response:", {
      url: resp.url,
      status: resp.status,
      detail: text.slice(0, 200),
    });
    throw new Error("This service is temporarily unavailable.");
  }
  return data as T;
}

export async function fetchApiOverview(): Promise<ApiOverviewResponse> {
  const resp = await fetch("/api/hub/overview");
  return parseJsonOrThrow<ApiOverviewResponse>(resp);
}

export async function fetchApiCatalog(params: {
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
}): Promise<ApiCatalogResponse> {
  const qs = new URLSearchParams();
  if (params.search) qs.set("search", params.search);
  if (params.categoryId && params.categoryId !== "all") qs.set("categoryId", params.categoryId);
  if (params.authType && params.authType !== "all") qs.set("authType", params.authType);
  if (params.httpsOnly) qs.set("httpsOnly", "true");
  if (params.corsYesOnly) qs.set("corsYesOnly", "true");
  if (params.status && params.status !== "all") qs.set("status", params.status);
  if (params.enabled && params.enabled !== "all") qs.set("enabled", params.enabled);
  if (params.executableOnly) qs.set("executableOnly", "true");
  if (params.page) qs.set("page", String(params.page));
  if (params.pageSize) qs.set("pageSize", String(params.pageSize));

  const resp = await fetch(`/api/hub/apis?${qs.toString()}`);
  return parseJsonOrThrow<ApiCatalogResponse>(resp);
}

export async function fetchApiDetail(apiId: string): Promise<ApiDetailResponse> {
  const resp = await fetch(`/api/hub/apis/${encodeURIComponent(apiId)}`);
  return parseJsonOrThrow<ApiDetailResponse>(resp);
}

export async function fetchApiCategories(): Promise<ApiCategory[]> {
  const resp = await fetch("/api/hub/categories");
  const data = await parseJsonOrThrow<{ categories: ApiCategory[] }>(resp);
  return data.categories || [];
}

export async function fetchApiAnalytics(): Promise<ApiAnalyticsSummary> {
  const resp = await fetch("/api/hub/analytics");
  return parseJsonOrThrow<ApiAnalyticsSummary>(resp);
}

export async function triggerRepoSync(): Promise<ApiSyncResponse> {
  const headers = await getAuthHeaders(true);
  const resp = await fetch("/api/hub/sync", { method: "POST", headers });
  return parseJsonOrThrow<ApiSyncResponse>(resp);
}

export async function updateApiEntry(
  apiId: string,
  patch: Partial<ApiEntry>
): Promise<ApiEntry> {
  const headers = await getAuthHeaders(true);
  const resp = await fetch(`/api/hub/apis/${encodeURIComponent(apiId)}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(patch),
  });
  const data = await parseJsonOrThrow<{ api: ApiEntry }>(resp);
  return data.api;
}

export async function deleteApiEntry(apiId: string): Promise<void> {
  const headers = await getAuthHeaders(false);
  const resp = await fetch(`/api/hub/apis/${encodeURIComponent(apiId)}`, {
    method: "DELETE",
    headers,
  });
  await parseJsonOrThrow<{ deleted: boolean }>(resp);
}

export async function saveApiCredentials(
  apiId: string,
  payload: {
    apiKey?: string;
    oauthToken?: string;
    customHeaderName?: string;
    customHeaderValue?: string;
    queryParamName?: string;
    authHeaderName?: string;
  }
): Promise<ApiCredentialMeta> {
  const headers = await getAuthHeaders(true);
  const resp = await fetch(`/api/hub/apis/${encodeURIComponent(apiId)}/credentials`, {
    method: "PUT",
    headers,
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ credentialMeta: ApiCredentialMeta }>(resp);
  return data.credentialMeta;
}

export async function deleteApiCredentials(apiId: string): Promise<ApiCredentialMeta> {
  const headers = await getAuthHeaders(false);
  const resp = await fetch(`/api/hub/apis/${encodeURIComponent(apiId)}/credentials`, {
    method: "DELETE",
    headers,
  });
  const data = await parseJsonOrThrow<{ credentialMeta: ApiCredentialMeta }>(resp);
  return data.credentialMeta;
}

export async function runApiHealthTest(
  apiId: string
): Promise<{ result: ApiTestResult; api: ApiEntry }> {
  const headers = await getAuthHeaders(true);
  const resp = await fetch(`/api/hub/apis/${encodeURIComponent(apiId)}/test`, {
    method: "POST",
    headers,
  });
  return parseJsonOrThrow<{ result: ApiTestResult; api: ApiEntry }>(resp);
}

export async function updateHubConfig(
  patch: Partial<ApiHubConfig>
): Promise<ApiHubConfig> {
  const headers = await getAuthHeaders(true);
  const resp = await fetch("/api/hub/config", {
    method: "PATCH",
    headers,
    body: JSON.stringify(patch),
  });
  const data = await parseJsonOrThrow<{ config: ApiHubConfig }>(resp);
  return data.config;
}
