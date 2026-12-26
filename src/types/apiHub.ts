export type ApiAuthType =
  | "No Auth"
  | "apiKey"
  | "OAuth"
  | "X-Mashape-Key"
  | "User-Agent"
  | "Unknown";

export type ApiPricingStatus = "free" | "paid" | "freemium" | "unknown";

export type ApiIntegrationStatus =
  | "untested"
  | "active"
  | "degraded"
  | "offline"
  | "disabled";

export type ApiCorsSupport = "Yes" | "No" | "Unknown";

export interface ApiEntry {
  id: string;
  name: string;
  category: string;
  categoryId: string;
  description: string;
  baseUrl: string;
  docUrl: string;
  authType: ApiAuthType;
  httpsSupport: boolean;
  corsSupport: ApiCorsSupport;
  pricingStatus: ApiPricingStatus;
  status: ApiIntegrationStatus;
  enabled: boolean;
  isVerified: boolean;
  sourceRepo: string;
  requestMethod: "GET" | "POST";
  testEndpoint?: string;
  executionTemplate?: string;
  authHeaderName?: string;
  queryParamName?: string;
  timeoutMs: number;
  rateLimitPerMin: number;
  cacheTtlSeconds: number;
  lastTestedAt?: string;
  lastLatencyMs?: number;
  lastHttpStatus?: number;
  lastError?: string;
  notes?: string;
  tags: string[];
  updatedAt: string;
  updatedAtMs: number;
}

export interface ApiCategory {
  id: string;
  name: string;
  totalCount: number;
  enabledCount: number;
  activeCount: number;
  offlineCount: number;
  updatedAt: string;
}

export interface ApiCredentialMeta {
  apiId: string;
  hasApiKey: boolean;
  apiKeyHint?: string;
  hasOAuthToken: boolean;
  oauthHint?: string;
  hasCustomHeader: boolean;
  customHeaderName?: string;
  queryParamName?: string;
  authHeaderName?: string;
  updatedAt?: string;
}

export interface ApiUsageLog {
  id: string;
  apiId: string;
  apiName: string;
  category: string;
  status: "success" | "error" | "timeout" | "rate_limited" | "blocked";
  httpStatus?: number;
  latencyMs: number;
  cacheHit: boolean;
  source: "gateway" | "test" | "chat_tool";
  errorMessage?: string;
  requestedAt: string;
  requestedAtMs: number;
}

export interface ApiHubConfig {
  defaultTimeoutMs: number;
  defaultRateLimitPerMin: number;
  defaultCacheTtlSeconds: number;
  autoSyncEnabled: boolean;
  syncIntervalHours: number;
  aiToolRoutingEnabled: boolean;
  lastSyncedAt?: string;
  lastSyncCount: number;
  lastSyncStatus: "never" | "success" | "error";
  lastSyncError?: string;
  sourceRepoUrl: string;
}

export interface ApiAnalyticsSummary {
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
  successCount: number;
  errorCount: number;
  successRate: number;
  avgLatencyMs: number;
  cacheHitRate: number;
  topApis: Array<{
    apiId: string;
    apiName: string;
    category: string;
    requests: number;
    successRate: number;
    avgLatencyMs: number;
  }>;
  categoryUsage: Array<{
    category: string;
    requests: number;
    apiCount: number;
  }>;
  recentLogs: ApiUsageLog[];
}

export interface ApiTestResult {
  ok: boolean;
  apiId: string;
  status: ApiIntegrationStatus;
  httpStatus?: number;
  latencyMs: number;
  cacheHit: boolean;
  testedUrl: string;
  preview?: string;
  error?: string;
  testedAt: string;
}
