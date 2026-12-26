import React from "react";
import { Activity, AlertTriangle, CheckCircle2, Clock, Database, RefreshCw } from "lucide-react";
import type { ApiAnalyticsSummary } from "../../types/apiHub";

export default function ApiAnalyticsTab({
  analytics,
  loading,
  onRefresh,
}: {
  analytics: ApiAnalyticsSummary | null;
  loading: boolean;
  onRefresh: () => void;
}) {
  if (loading && !analytics) {
    return (
      <div className="py-12 text-center text-sm text-[#8B91A0]">
        Loading usage analytics...
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="py-12 text-center text-sm text-[#8B91A0]">
        No analytics data available.
      </div>
    );
  }

  const maxCatReqs = Math.max(
    1,
    ...analytics.categoryUsage.map((c) => Math.max(c.requests, 0))
  );

  return (
    <div className="flex flex-col gap-5 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[#E0E2ED]">
            Usage Analytics & Monitoring
          </h3>
          <p className="text-xs text-[#8B91A0]">
            Real gateway request metrics across tests, direct executions, and chat tool calls.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-[#181C23] hover:bg-[#262A32] border border-[#31353D] text-xs font-medium text-[#E0E2ED] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-4">
          <div className="flex items-center justify-between text-[#8B91A0] mb-1.5">
            <span className="text-[11px] uppercase tracking-wider">Requests</span>
            <Activity className="w-4 h-4 text-[#0A84FF]" />
          </div>
          <p className="text-2xl font-bold text-[#E0E2ED]">{analytics.totalRequests}</p>
          <p className="text-[11px] text-[#8B91A0] mt-0.5">
            {analytics.successCount} ok · {analytics.errorCount} failed
          </p>
        </div>

        <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-4">
          <div className="flex items-center justify-between text-[#8B91A0] mb-1.5">
            <span className="text-[11px] uppercase tracking-wider">Success Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-[#E0E2ED]">
            {analytics.totalRequests > 0 ? `${analytics.successRate}%` : "—"}
          </p>
          <p className="text-[11px] text-[#8B91A0] mt-0.5">
            {analytics.activeCount} active APIs
          </p>
        </div>

        <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-4">
          <div className="flex items-center justify-between text-[#8B91A0] mb-1.5">
            <span className="text-[11px] uppercase tracking-wider">Avg Latency</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-[#E0E2ED]">
            {analytics.avgLatencyMs > 0 ? `${analytics.avgLatencyMs}ms` : "—"}
          </p>
          <p className="text-[11px] text-[#8B91A0] mt-0.5">Across logged calls</p>
        </div>

        <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-4">
          <div className="flex items-center justify-between text-[#8B91A0] mb-1.5">
            <span className="text-[11px] uppercase tracking-wider">Cache Hits</span>
            <Database className="w-4 h-4 text-[#0A84FF]" />
          </div>
          <p className="text-2xl font-bold text-[#E0E2ED]">
            {analytics.totalRequests > 0 ? `${analytics.cacheHitRate}%` : "—"}
          </p>
          <p className="text-[11px] text-[#8B91A0] mt-0.5">In-memory GET cache</p>
        </div>
      </div>

      {/* Category & Top APIs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8B91A0] mb-3">
            Category Usage
          </h4>
          <div className="flex flex-col gap-2.5">
            {analytics.categoryUsage.map((item) => {
              const pct = analytics.totalRequests > 0
                ? Math.round((item.requests / maxCatReqs) * 100)
                : 0;
              return (
                <div key={item.category} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#E0E2ED] truncate">{item.category}</span>
                    <span className="text-[#8B91A0] shrink-0">
                      {item.requests} calls · {item.apiCount} APIs
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#10131B] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0A84FF] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8B91A0] mb-3">
            Top Called APIs
          </h4>
          {analytics.topApis.length === 0 ? (
            <p className="text-xs text-[#8B91A0] py-6 text-center">
              Run a live API test or ask Aetrix AI a weather/currency/dictionary question to see metrics here.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {analytics.topApis.map((row) => (
                <div
                  key={row.apiId}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#10131B] border border-[#31353D] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#E0E2ED] truncate">{row.apiName}</p>
                    <p className="text-[11px] text-[#8B91A0]">{row.category}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[#E0E2ED] font-medium">{row.requests} req</p>
                    <p className="text-[11px] text-[#8B91A0]">
                      {row.successRate}% ok · {row.avgLatencyMs}ms
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Logs */}
      <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-4">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8B91A0] mb-3">
          Recent Gateway Logs
        </h4>
        {analytics.recentLogs.length === 0 ? (
          <p className="text-xs text-[#8B91A0] py-6 text-center">No requests logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="text-[#8B91A0] border-b border-[#31353D]">
                  <th className="py-2 pr-3 font-medium">API</th>
                  <th className="py-2 pr-3 font-medium">Source</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Latency</th>
                  <th className="py-2 font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#31353D]/60">
                {analytics.recentLogs.map((log) => (
                  <tr key={log.id} className="text-[#C0C6D6]">
                    <td className="py-2 pr-3 font-medium text-[#E0E2ED] whitespace-nowrap">
                      {log.apiName}
                    </td>
                    <td className="py-2 pr-3 text-[#8B91A0] whitespace-nowrap">
                      {log.source.replace("_", " ")}
                      {log.cacheHit ? " (cache)" : ""}
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap">
                      {log.status === "success" ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" />
                          {log.httpStatus || 200}
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 text-rose-400"
                          title={log.errorMessage}
                        >
                          <AlertTriangle className="w-3 h-3" />
                          {log.httpStatus || log.status}
                        </span>
                      )}
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap">{log.latencyMs}ms</td>
                    <td className="py-2 text-[#8B91A0] whitespace-nowrap">
                      {new Date(log.requestedAt).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
