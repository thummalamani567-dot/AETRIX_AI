import React, { useState, useEffect } from "react";
import { Lock, RefreshCw, Save, ShieldCheck } from "lucide-react";
import type { ApiHubConfig } from "../../types/apiHub";
import { updateHubConfig } from "../../services/apiHubService";

export default function ApiHubSettingsTab({
  config,
  isAdmin,
  isSyncing,
  onSync,
  onSaved,
  onNotify,
}: {
  config: ApiHubConfig | null;
  isAdmin: boolean;
  isSyncing: boolean;
  onSync: () => void;
  onSaved: (cfg: ApiHubConfig) => void;
  onNotify: (msg: string, type?: "success" | "info" | "error") => void;
}) {
  const [timeoutMs, setTimeoutMs] = useState(7000);
  const [rateLimitPerMin, setRateLimitPerMin] = useState(30);
  const [cacheTtlSeconds, setCacheTtlSeconds] = useState(120);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [syncIntervalHours, setSyncIntervalHours] = useState(24);
  const [aiToolRoutingEnabled, setAiToolRoutingEnabled] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!config) return;
    setTimeoutMs(config.defaultTimeoutMs);
    setRateLimitPerMin(config.defaultRateLimitPerMin);
    setCacheTtlSeconds(config.defaultCacheTtlSeconds);
    setAutoSyncEnabled(config.autoSyncEnabled);
    setSyncIntervalHours(config.syncIntervalHours);
    setAiToolRoutingEnabled(config.aiToolRoutingEnabled);
  }, [config]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onNotify("Sign in with the verified admin account to change gateway settings.", "info");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateHubConfig({
        defaultTimeoutMs: timeoutMs,
        defaultRateLimitPerMin: rateLimitPerMin,
        defaultCacheTtlSeconds: cacheTtlSeconds,
        autoSyncEnabled,
        syncIntervalHours,
        aiToolRoutingEnabled,
      });
      onSaved(updated);
      onNotify("API Hub settings saved.", "success");
    } catch (err: any) {
      onNotify(err?.message || "Could not save settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-4 pb-8 max-w-2xl">
      <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#0A84FF] shrink-0 mt-0.5" />
        <div className="text-xs text-[#C0C6D6] leading-relaxed">
          <p className="font-semibold text-[#E0E2ED] mb-1">Security Architecture</p>
          All outbound requests pass through the Aetrix backend API Gateway with host validation, redirect checks, rate limiting, timeouts, response size limits, and encrypted server-side credential storage. Secret keys are never exposed in browser code.
        </div>
      </div>

      <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-4 flex flex-col gap-4">
        <h3 className="text-sm font-semibold text-[#E0E2ED]">Gateway Defaults</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-[#8B91A0]">Timeout (ms)</span>
            <input
              type="number"
              min={1000}
              max={30000}
              value={timeoutMs}
              disabled={!isAdmin}
              onChange={(e) => setTimeoutMs(Number(e.target.value) || 7000)}
              className="h-9 px-3 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-[#8B91A0]">Rate Limit (/min)</span>
            <input
              type="number"
              min={1}
              max={600}
              value={rateLimitPerMin}
              disabled={!isAdmin}
              onChange={(e) => setRateLimitPerMin(Number(e.target.value) || 30)}
              className="h-9 px-3 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-[#8B91A0]">GET Cache TTL (sec)</span>
            <input
              type="number"
              min={0}
              max={3600}
              value={cacheTtlSeconds}
              disabled={!isAdmin}
              onChange={(e) => setCacheTtlSeconds(Number(e.target.value) || 0)}
              className="h-9 px-3 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
            />
          </label>
        </div>

        <label className="flex items-center justify-between gap-3 pt-2 border-t border-[#31353D]/60 cursor-pointer">
          <div>
            <p className="text-xs font-medium text-[#E0E2ED]">AI Tool Selection in Chat</p>
            <p className="text-[11px] text-[#8B91A0]">
              Automatically call enabled public APIs for matching questions (weather, currency, dictionary, countries, Wikipedia, books, tech news).
            </p>
          </div>
          <input
            type="checkbox"
            checked={aiToolRoutingEnabled}
            disabled={!isAdmin}
            onChange={(e) => setAiToolRoutingEnabled(e.target.checked)}
            className="w-4 h-4 accent-[#0A84FF] shrink-0"
          />
        </label>
      </div>

      <div className="rounded-2xl bg-[#181C23] border border-[#31353D] p-4 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#E0E2ED]">Repository Synchronization</h3>
            <p className="text-[11px] text-[#8B91A0] mt-0.5">
              Source: github.com/public-apis/public-apis
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              disabled={isSyncing}
              onClick={onSync}
              className="inline-flex items-center gap-1.5 px-3 h-8 rounded-xl bg-[#262A32] hover:bg-[#31353D] disabled:opacity-60 text-xs font-medium text-[#E0E2ED] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
              Sync Now
            </button>
          )}
        </div>

        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-xs text-[#E0E2ED]">Enable periodic automatic sync</span>
          <input
            type="checkbox"
            checked={autoSyncEnabled}
            disabled={!isAdmin}
            onChange={(e) => setAutoSyncEnabled(e.target.checked)}
            className="w-4 h-4 accent-[#0A84FF]"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs max-w-[200px]">
          <span className="text-[#8B91A0]">Sync Interval (hours)</span>
          <input
            type="number"
            min={1}
            max={168}
            value={syncIntervalHours}
            disabled={!isAdmin || !autoSyncEnabled}
            onChange={(e) => setSyncIntervalHours(Number(e.target.value) || 24)}
            className="h-9 px-3 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
          />
        </label>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={!isAdmin || saving}
          className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-[#0A84FF] hover:bg-[#0A84FF]/90 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
        >
          {isAdmin ? <Save className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          {saving ? "Saving..." : isAdmin ? "Save Configuration" : "Admin Sign-In Required"}
        </button>
      </div>
    </form>
  );
}
