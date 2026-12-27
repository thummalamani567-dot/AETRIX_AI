import React from "react";
import {
  Activity,
  CheckCircle2,
  Clock,
  FolderKanban,
  Globe,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import type { ApiOverviewResponse } from "../../services/apiHubService";

export default function ApiOverviewTab({
  overview,
  unavailable,
  isSyncing,
  isAdmin,
  onRetry,
  onSync,
  onOpenCatalog,
  onOpenCategory,
  onOpenAnalytics,
}: {
  overview: ApiOverviewResponse | null;
  unavailable?: boolean;
  isSyncing: boolean;
  isAdmin: boolean;
  onRetry?: () => void;
  onSync: () => void;
  onOpenCatalog: (filter?: { enabled?: "all" | "true" | "false"; executableOnly?: boolean }) => void;
  onOpenCategory: (categoryId: string) => void;
  onOpenAnalytics: () => void;
}) {
  if (!overview) {
    if (unavailable) {
      return (
        <div className="py-12 flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-[#C0C6D6]">
            The API registry is temporarily unavailable.
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl bg-[#262A32] hover:bg-[#31353D] border border-[#31353D] text-xs font-medium text-[#E0E2ED] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Try again
            </button>
          )}
        </div>
      );
    }
    return (
      <div className="py-12 text-center text-sm text-[#8B91A0]">
        Loading API Hub registry...
      </div>
    );
  }

  const { summary, config, topCategories } = overview;

  return (
    <div className="flex flex-col gap-5 pb-8">
      {/* Honesty / Verification notice */}
      <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#0A84FF]/15 border border-[#0A84FF]/30 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4.5 h-4.5 text-[#0A84FF]" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#E0E2ED]">
              Live Registry Status
            </p>
            <p className="text-xs text-[#8B91A0] mt-0.5 leading-relaxed">
              {summary.totalApis.toLocaleString()} public APIs indexed from GitHub.{" "}
              <span className="text-[#C0C6D6] font-medium">
                {summary.testedCount} tested ({summary.activeCount} active)
              </span>{" "}
              — entries remain <span className="text-slate-300">Untested</span> until probed live through the gateway.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={onSync}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[#0A84FF] hover:bg-[#0A84FF]/90 disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
              {isSyncing ? "Syncing..." : "Sync Repo"}
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenCatalog({ executableOnly: true })}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[#262A32] hover:bg-[#31353D] text-[#E0E2ED] text-xs font-medium border border-[#31353D] transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#0A84FF]" />
            Chat Tools
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onOpenCatalog({ enabled: "all" })}
          className="text-left rounded-2xl bg-[#181C23] border border-[#31353D] hover:border-[#0A84FF]/40 p-4 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#8B91A0] mb-2">
            <span className="text-[11px] font-medium uppercase tracking-wider">Indexed APIs</span>
            <Globe className="w-4 h-4 text-[#0A84FF]" />
          </div>
          <p className="text-2xl font-bold text-[#E0E2ED]">{summary.totalApis.toLocaleString()}</p>
          <p className="text-[11px] text-[#8B91A0] mt-1">{summary.totalCategories} categories</p>
        </button>

        <button
          type="button"
          onClick={() => onOpenCatalog({ enabled: "true" })}
          className="text-left rounded-2xl bg-[#181C23] border border-[#31353D] hover:border-emerald-500/40 p-4 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#8B91A0] mb-2">
            <span className="text-[11px] font-medium uppercase tracking-wider">Enabled</span>
            <Zap className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-[#E0E2ED]">{summary.enabledCount}</p>
          <p className="text-[11px] text-emerald-400/90 mt-1">{summary.activeCount} verified active</p>
        </button>

        <button
          type="button"
          onClick={onOpenAnalytics}
          className="text-left rounded-2xl bg-[#181C23] border border-[#31353D] hover:border-[#0A84FF]/40 p-4 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#8B91A0] mb-2">
            <span className="text-[11px] font-medium uppercase tracking-wider">Gateway Calls</span>
            <Activity className="w-4 h-4 text-[#0A84FF]" />
          </div>
          <p className="text-2xl font-bold text-[#E0E2ED]">{summary.totalRequests}</p>
          <p className="text-[11px] text-[#8B91A0] mt-1">
            {summary.totalRequests > 0 ? `${summary.successRate}% success` : "No calls yet"}
          </p>
        </button>

        <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-4">
          <div className="flex items-center justify-between text-[#8B91A0] mb-2">
            <span className="text-[11px] font-medium uppercase tracking-wider">Avg Latency</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-[#E0E2ED]">
            {summary.avgLatencyMs > 0 ? `${summary.avgLatencyMs}ms` : "—"}
          </p>
          <p className="text-[11px] text-[#8B91A0] mt-1">
            Cache hit: {summary.cacheHitRate}%
          </p>
        </div>
      </div>

      {/* Sync metadata + Top categories */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#E0E2ED]">Gateway & Sync</h3>
            <CheckCircle2
              className={`w-4 h-4 ${
                config.lastSyncStatus === "success"
                  ? "text-emerald-400"
                  : config.lastSyncStatus === "error"
                    ? "text-rose-400"
                    : "text-[#8B91A0]"
              }`}
            />
          </div>
          <div className="flex flex-col gap-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#8B91A0]">AI Tool Routing</span>
              <span className={config.aiToolRoutingEnabled ? "text-emerald-400 font-medium" : "text-zinc-400"}>
                {config.aiToolRoutingEnabled ? "Enabled" : "Disabled"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8B91A0]">Auto-Sync</span>
              <span className="text-[#C0C6D6]">
                {config.autoSyncEnabled ? `Every ${config.syncIntervalHours}h` : "Manual"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8B91A0]">Default Timeout</span>
              <span className="text-[#C0C6D6]">{config.defaultTimeoutMs}ms</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8B91A0]">Rate Limit</span>
              <span className="text-[#C0C6D6]">{config.defaultRateLimitPerMin}/min</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8B91A0]">Last Sync</span>
              <span className="text-[#C0C6D6]">
                {config.lastSyncedAt
                  ? new Date(config.lastSyncedAt).toLocaleDateString()
                  : "Never"}
              </span>
            </div>
          </div>
          {config.lastSyncError && (
            <p className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl p-2.5 leading-snug">
              {config.lastSyncError}
            </p>
          )}
        </div>

        <div className="lg:col-span-2 rounded-2xl bg-[#181C23] border border-[#31353D] p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-[#E0E2ED] flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-[#0A84FF]" />
              Categories Snapshot
            </h3>
            <span className="text-[11px] text-[#8B91A0]">
              {summary.untestedCount} untested · {summary.offlineCount} offline
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {topCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onOpenCategory(cat.id)}
                className="text-left rounded-xl bg-[#10131B] border border-[#31353D] hover:border-[#0A84FF]/50 p-3 transition-colors cursor-pointer"
              >
                <p className="text-xs font-medium text-[#E0E2ED] truncate">{cat.name}</p>
                <p className="text-[11px] text-[#8B91A0] mt-1">
                  {cat.totalCount} APIs
                  {cat.enabledCount > 0 ? (
                    <span className="text-emerald-400"> · {cat.enabledCount} on</span>
                  ) : null}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
