import React, { useEffect, useState, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FlaskConical,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  fetchApiCatalog,
  runApiHealthTest,
  updateApiEntry,
  type ApiCatalogResponse,
} from "../../services/apiHubService";
import type { ApiCategory, ApiEntry } from "../../types/apiHub";
import { ApiAuthBadge, ApiStatusBadge } from "./statusBadge";

export interface CatalogInitialFilters {
  categoryId?: string;
  enabled?: "all" | "true" | "false";
  executableOnly?: boolean;
}

export default function ApiCatalogTab({
  categories,
  initialFilters,
  isAdmin,
  onSelectApi,
  onNotify,
  onDataChanged,
}: {
  categories: ApiCategory[];
  initialFilters?: CatalogInitialFilters;
  isAdmin: boolean;
  onSelectApi: (apiId: string) => void;
  onNotify: (msg: string, type?: "success" | "info" | "error") => void;
  onDataChanged: () => void;
}) {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState(initialFilters?.categoryId || "all");
  const [authType, setAuthType] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [enabledFilter, setEnabledFilter] = useState<"all" | "true" | "false">(
    initialFilters?.enabled || "all"
  );
  const [httpsOnly, setHttpsOnly] = useState(false);
  const [executableOnly, setExecutableOnly] = useState(Boolean(initialFilters?.executableOnly));
  const [page, setPage] = useState(1);

  const [data, setData] = useState<ApiCatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (initialFilters?.categoryId !== undefined) setCategoryId(initialFilters.categoryId);
    if (initialFilters?.enabled !== undefined) setEnabledFilter(initialFilters.enabled);
    if (initialFilters?.executableOnly !== undefined) setExecutableOnly(initialFilters.executableOnly);
    setPage(1);
  }, [initialFilters]);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchApiCatalog({
        search,
        categoryId,
        authType,
        status: statusFilter,
        enabled: enabledFilter,
        httpsOnly,
        executableOnly,
        page,
        pageSize: 24,
      });
      setData(res);
    } catch (err: any) {
      onNotify(err?.message || "Could not load API catalog.", "error");
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, authType, statusFilter, enabledFilter, httpsOnly, executableOnly, page, onNotify]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadCatalog();
    }, 180);
    return () => clearTimeout(t);
  }, [loadCatalog]);

  const handleToggle = async (api: ApiEntry) => {
    if (!isAdmin) {
      onNotify("Sign in with the admin Google account to enable or disable APIs.", "info");
      return;
    }
    setBusyId(api.id);
    try {
      await updateApiEntry(api.id, { enabled: !api.enabled });
      onNotify(`${api.name} ${!api.enabled ? "enabled" : "disabled"}.`, "success");
      await loadCatalog();
      onDataChanged();
    } catch (err: any) {
      onNotify(err?.message || "Failed to update API.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickTest = async (api: ApiEntry) => {
    setBusyId(api.id);
    try {
      const { result } = await runApiHealthTest(api.id);
      if (result.ok) {
        onNotify(`${api.name}: Live check OK (${result.latencyMs}ms).`, "success");
      } else {
        onNotify(`${api.name}: ${result.error || "Check failed."}`, "error");
      }
      await loadCatalog();
      onDataChanged();
    } catch (err: any) {
      onNotify(err?.message || "Health test failed.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-8">
      {/* Search + Filter Controls */}
      <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-3.5 flex flex-col gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8B91A0] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search APIs by name, description, category, or tag..."
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#10131B] border border-[#31353D] text-sm text-[#E0E2ED] placeholder-[#8B91A0] focus:outline-none focus:border-[#0A84FF]"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className="h-9 px-2.5 rounded-xl bg-[#10131B] border border-[#31353D] text-xs text-[#E0E2ED] focus:outline-none focus:border-[#0A84FF]"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.totalCount})
              </option>
            ))}
          </select>

          <select
            value={authType}
            onChange={(e) => {
              setAuthType(e.target.value);
              setPage(1);
            }}
            className="h-9 px-2.5 rounded-xl bg-[#10131B] border border-[#31353D] text-xs text-[#E0E2ED] focus:outline-none focus:border-[#0A84FF]"
          >
            <option value="all">All Auth Types</option>
            <option value="No Auth">No Auth</option>
            <option value="apiKey">apiKey</option>
            <option value="OAuth">OAuth</option>
            <option value="X-Mashape-Key">X-Mashape-Key</option>
            <option value="User-Agent">User-Agent</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-2.5 rounded-xl bg-[#10131B] border border-[#31353D] text-xs text-[#E0E2ED] focus:outline-none focus:border-[#0A84FF]"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="degraded">Degraded</option>
            <option value="untested">Untested</option>
            <option value="offline">Offline</option>
            <option value="disabled">Disabled</option>
          </select>

          <select
            value={enabledFilter}
            onChange={(e) => {
              setEnabledFilter(e.target.value as "all" | "true" | "false");
              setPage(1);
            }}
            className="h-9 px-2.5 rounded-xl bg-[#10131B] border border-[#31353D] text-xs text-[#E0E2ED] focus:outline-none focus:border-[#0A84FF]"
          >
            <option value="all">Enabled & Disabled</option>
            <option value="true">Enabled Only</option>
            <option value="false">Disabled Only</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#C0C6D6]">
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={httpsOnly}
              onChange={(e) => {
                setHttpsOnly(e.target.checked);
                setPage(1);
              }}
              className="accent-[#0A84FF]"
            />
            HTTPS only
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={executableOnly}
              onChange={(e) => {
                setExecutableOnly(e.target.checked);
                setPage(1);
              }}
              className="accent-[#0A84FF]"
            />
            <Sparkles className="w-3 h-3 text-[#0A84FF]" />
            Chat-ready tools
          </label>
          <span className="ml-auto text-[11px] text-[#8B91A0] flex items-center gap-1">
            <SlidersHorizontal className="w-3 h-3" />
            {data ? `${data.total.toLocaleString()} matches` : "Loading..."}
          </span>
        </div>
      </div>

      {/* Results */}
      {loading && !data ? (
        <div className="py-10 text-center text-sm text-[#8B91A0]">Loading APIs...</div>
      ) : data && data.items.length === 0 ? (
        <div className="rounded-2xl bg-[#181C23] border border-[#31353D] py-12 text-center text-sm text-[#8B91A0]">
          No APIs match your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data?.items.map((api) => {
            const isBusy = busyId === api.id;
            return (
              <div
                key={api.id}
                className="rounded-2xl bg-[#181C23] border border-[#31353D] hover:border-[#0A84FF]/40 p-4 flex flex-col gap-3 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onSelectApi(api.id)}
                        className="text-sm font-semibold text-[#E0E2ED] hover:text-[#0A84FF] truncate cursor-pointer text-left"
                      >
                        {api.name}
                      </button>
                      {api.executionTemplate && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#0A84FF]/15 text-[#7CC4FF] text-[10px] font-medium">
                          <Sparkles className="w-2.5 h-2.5" />
                          Tool
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#8B91A0] mt-0.5">{api.category}</p>
                  </div>

                  {/* Enable / Disable switch */}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleToggle(api)}
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                      api.enabled ? "bg-[#0A84FF]" : "bg-[#31353D]"
                    } ${!isAdmin ? "opacity-60" : ""}`}
                    aria-label={api.enabled ? `Disable ${api.name}` : `Enable ${api.name}`}
                    title={isAdmin ? "Toggle API enabled" : "Admin sign-in required"}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                        api.enabled ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <p className="text-xs text-[#C0C6D6] line-clamp-2 leading-relaxed">
                  {api.description}
                </p>

                <div className="flex flex-wrap items-center gap-1.5">
                  <ApiStatusBadge status={api.status} />
                  <ApiAuthBadge authType={api.authType} />
                  {api.httpsSupport && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#10131B] border border-[#31353D] text-emerald-300/90">
                      HTTPS
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#10131B] border border-[#31353D] text-[#8B91A0]">
                    CORS: {api.corsSupport}
                  </span>
                  {api.lastLatencyMs !== undefined && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#10131B] border border-[#31353D] text-[#C0C6D6]">
                      {api.lastLatencyMs}ms
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#31353D]/70 mt-auto gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleQuickTest(api)}
                      className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-[#262A32] hover:bg-[#31353D] disabled:opacity-50 text-[11px] font-medium text-[#E0E2ED] cursor-pointer"
                    >
                      <FlaskConical className="w-3 h-3 text-[#0A84FF]" />
                      Test
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectApi(api.id)}
                      className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-[#10131B] hover:bg-[#262A32] border border-[#31353D] text-[11px] font-medium text-[#C0C6D6] cursor-pointer"
                    >
                      Configure
                    </button>
                  </div>
                  <a
                    href={api.docUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#8B91A0] hover:text-[#0A84FF]"
                  >
                    Docs
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3 h-9 rounded-xl bg-[#181C23] border border-[#31353D] disabled:opacity-40 text-xs text-[#E0E2ED] cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Previous
          </button>
          <span className="text-xs text-[#8B91A0]">
            Page {data.page} of {data.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= data.totalPages}
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-3 h-9 rounded-xl bg-[#181C23] border border-[#31353D] disabled:opacity-40 text-xs text-[#E0E2ED] cursor-pointer"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
