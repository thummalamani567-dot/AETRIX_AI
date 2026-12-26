import React, { useEffect, useState } from "react";
import {
  ExternalLink,
  FlaskConical,
  KeyRound,
  Lock,
  Save,
  Trash2,
  X,
} from "lucide-react";
import type {
  ApiCredentialMeta,
  ApiEntry,
  ApiPricingStatus,
  ApiTestResult,
} from "../../types/apiHub";
import {
  deleteApiCredentials,
  deleteApiEntry,
  fetchApiDetail,
  runApiHealthTest,
  saveApiCredentials,
  updateApiEntry,
} from "../../services/apiHubService";
import { ApiAuthBadge, ApiStatusBadge } from "./statusBadge";

type ModalTab = "overview" | "config" | "credentials";

export default function ApiDetailModal({
  apiId,
  isAdmin,
  onClose,
  onNotify,
  onChanged,
}: {
  apiId: string;
  isAdmin: boolean;
  onClose: () => void;
  onNotify: (msg: string, type?: "success" | "info" | "error") => void;
  onChanged: () => void;
}) {
  const [tab, setTab] = useState<ModalTab>("overview");
  const [loading, setLoading] = useState(true);
  const [api, setApi] = useState<ApiEntry | null>(null);
  const [credMeta, setCredMeta] = useState<ApiCredentialMeta | null>(null);
  const [testResult, setTestResult] = useState<ApiTestResult | null>(null);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  // Configuration form state
  const [testEndpoint, setTestEndpoint] = useState("");
  const [requestMethod, setRequestMethod] = useState<"GET" | "POST">("GET");
  const [pricingStatus, setPricingStatus] = useState<ApiPricingStatus>("unknown");
  const [timeoutMs, setTimeoutMs] = useState(7000);
  const [rateLimitPerMin, setRateLimitPerMin] = useState(30);
  const [cacheTtlSeconds, setCacheTtlSeconds] = useState(120);
  const [notes, setNotes] = useState("");

  // Write-only credentials state (never prefilled with raw secrets)
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [oauthInput, setOauthInput] = useState("");
  const [queryParamName, setQueryParamName] = useState("");
  const [authHeaderName, setAuthHeaderName] = useState("");
  const [customHeaderName, setCustomHeaderName] = useState("");
  const [customHeaderValue, setCustomHeaderValue] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchApiDetail(apiId)
      .then((res) => {
        if (!active) return;
        setApi(res.api);
        setCredMeta(res.credentialMeta);
        setTestEndpoint(res.api.testEndpoint || "");
        setRequestMethod(res.api.requestMethod || "GET");
        setPricingStatus(res.api.pricingStatus || "unknown");
        setTimeoutMs(res.api.timeoutMs || 7000);
        setRateLimitPerMin(res.api.rateLimitPerMin || 30);
        setCacheTtlSeconds(res.api.cacheTtlSeconds || 120);
        setNotes(res.api.notes || "");
        setQueryParamName(res.credentialMeta.queryParamName || "");
        setAuthHeaderName(res.credentialMeta.authHeaderName || "");
        setCustomHeaderName(res.credentialMeta.customHeaderName || "");
      })
      .catch((err: any) => {
        if (!active) return;
        onNotify(err?.message || "Could not load API details.", "error");
        onClose();
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiId, onClose, onNotify]);

  const handleRunTest = async () => {
    if (!api) return;
    setTesting(true);
    setTestResult(null);
    try {
      const { result, api: updatedApi } = await runApiHealthTest(api.id);
      setTestResult(result);
      setApi(updatedApi);
      onChanged();
      onNotify(
        result.ok
          ? `${api.name} responded OK (${result.latencyMs}ms).`
          : `${api.name}: ${result.error || "Probe failed."}`,
        result.ok ? "success" : "error"
      );
    } catch (err: any) {
      onNotify(err?.message || "Health probe failed.", "error");
    } finally {
      setTesting(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!api || !isAdmin) return;
    setSaving(true);
    try {
      const updated = await updateApiEntry(api.id, {
        testEndpoint,
        requestMethod,
        pricingStatus,
        timeoutMs,
        rateLimitPerMin,
        cacheTtlSeconds,
        notes,
      });
      setApi(updated);
      onChanged();
      onNotify("API configuration saved.", "success");
    } catch (err: any) {
      onNotify(err?.message || "Failed to save configuration.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCreds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!api || !isAdmin) return;
    setSaving(true);
    try {
      const meta = await saveApiCredentials(api.id, {
        apiKey: apiKeyInput || undefined,
        oauthToken: oauthInput || undefined,
        queryParamName,
        authHeaderName,
        customHeaderName,
        customHeaderValue: customHeaderValue || undefined,
      });
      setCredMeta(meta);
      setApiKeyInput("");
      setOauthInput("");
      setCustomHeaderValue("");
      onNotify("Credentials encrypted and saved server-side.", "success");
    } catch (err: any) {
      onNotify(err?.message || "Could not save credentials.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleClearCreds = async () => {
    if (!api || !isAdmin) return;
    setSaving(true);
    try {
      const meta = await deleteApiCredentials(api.id);
      setCredMeta(meta);
      onNotify("Stored credentials removed.", "info");
    } catch (err: any) {
      onNotify(err?.message || "Could not remove credentials.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteApi = async () => {
    if (!api || !isAdmin) return;
    setSaving(true);
    try {
      await deleteApiEntry(api.id);
      onChanged();
      onNotify(`${api.name} removed from registry.`, "info");
      onClose();
    } catch (err: any) {
      onNotify(err?.message || "Could not delete API.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] bg-[#14171F] border border-[#31353D] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#31353D] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#E0E2ED] truncate">
              {api?.name || "Loading..."}
            </h2>
            {api && (
              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                <ApiStatusBadge status={api.status} />
                <ApiAuthBadge authType={api.authType} />
                <span className="text-[11px] text-[#8B91A0]">{api.category}</span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#262A32] hover:bg-[#31353D] flex items-center justify-center text-[#C0C6D6] cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-5 pt-3 flex items-center gap-1 border-b border-[#31353D]">
          {(
            [
              { id: "overview", label: "Details & Test" },
              { id: "config", label: "Configuration" },
              { id: "credentials", label: "Credentials" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                tab === t.id
                  ? "border-[#0A84FF] text-[#E0E2ED]"
                  : "border-transparent text-[#8B91A0] hover:text-[#C0C6D6]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1">
          {loading || !api ? (
            <p className="py-10 text-center text-sm text-[#8B91A0]">Loading API details...</p>
          ) : tab === "overview" ? (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-[#C0C6D6] leading-relaxed">{api.description}</p>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-[#10131B] border border-[#31353D] p-3">
                  <span className="text-[#8B91A0] block mb-0.5">Base URL</span>
                  <span className="text-[#E0E2ED] break-all">{api.baseUrl}</span>
                </div>
                <div className="rounded-xl bg-[#10131B] border border-[#31353D] p-3">
                  <span className="text-[#8B91A0] block mb-0.5">Pricing Status</span>
                  <span className="text-[#E0E2ED] capitalize">{api.pricingStatus}</span>
                </div>
                <div className="rounded-xl bg-[#10131B] border border-[#31353D] p-3">
                  <span className="text-[#8B91A0] block mb-0.5">HTTPS / CORS</span>
                  <span className="text-[#E0E2ED]">
                    {api.httpsSupport ? "HTTPS Yes" : "HTTPS No"} · CORS {api.corsSupport}
                  </span>
                </div>
                <div className="rounded-xl bg-[#10131B] border border-[#31353D] p-3">
                  <span className="text-[#8B91A0] block mb-0.5">Last Tested</span>
                  <span className="text-[#E0E2ED]">
                    {api.lastTestedAt
                      ? `${new Date(api.lastTestedAt).toLocaleString()} (${api.lastLatencyMs ?? "—"}ms)`
                      : "Not tested yet"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={testing}
                  onClick={() => void handleRunTest()}
                  className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl bg-[#0A84FF] hover:bg-[#0A84FF]/90 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  {testing ? "Testing Live..." : "Run Live Health Test"}
                </button>
                <a
                  href={api.docUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[#262A32] hover:bg-[#31353D] text-xs font-medium text-[#E0E2ED]"
                >
                  Documentation
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                {isAdmin && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDeleteApi()}
                    className="ml-auto inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-medium text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>

              {testResult && (
                <div className="rounded-2xl bg-[#10131B] border border-[#31353D] p-3.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className={testResult.ok ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"}>
                      {testResult.ok ? "Live Check Passed" : "Live Check Failed"}
                    </span>
                    <span className="text-[#8B91A0]">
                      HTTP {testResult.httpStatus || "—"} · {testResult.latencyMs}ms
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8B91A0] break-all">{testResult.testedUrl}</p>
                  {testResult.error && (
                    <p className="text-xs text-rose-300">{testResult.error}</p>
                  )}
                  {testResult.preview && (
                    <pre className="text-[11px] text-[#C0C6D6] bg-[#181C23] border border-[#31353D] rounded-xl p-2.5 overflow-x-auto max-h-44 whitespace-pre-wrap break-all">
                      {testResult.preview}
                    </pre>
                  )}
                </div>
              )}
            </div>
          ) : tab === "config" ? (
            <form onSubmit={handleSaveConfig} className="flex flex-col gap-3.5">
              {!isAdmin && (
                <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl p-3 flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0" />
                  Sign in with the verified admin account to edit configuration.
                </p>
              )}

              <label className="flex flex-col gap-1 text-xs">
                <span className="text-[#8B91A0]">Test Endpoint URL</span>
                <input
                  type="url"
                  value={testEndpoint}
                  disabled={!isAdmin}
                  onChange={(e) => setTestEndpoint(e.target.value)}
                  placeholder={api.baseUrl}
                  className="h-9 px-3 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-[#8B91A0]">HTTP Method</span>
                  <select
                    value={requestMethod}
                    disabled={!isAdmin}
                    onChange={(e) => setRequestMethod(e.target.value as "GET" | "POST")}
                    className="h-9 px-2.5 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-[#8B91A0]">Pricing Status</span>
                  <select
                    value={pricingStatus}
                    disabled={!isAdmin}
                    onChange={(e) => setPricingStatus(e.target.value as ApiPricingStatus)}
                    className="h-9 px-2.5 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
                  >
                    <option value="unknown">Unknown</option>
                    <option value="free">Free (verified)</option>
                    <option value="freemium">Freemium</option>
                    <option value="paid">Paid</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-[#8B91A0]">Timeout (ms)</span>
                  <input
                    type="number"
                    min={1000}
                    max={30000}
                    value={timeoutMs}
                    disabled={!isAdmin}
                    onChange={(e) => setTimeoutMs(Number(e.target.value) || 7000)}
                    className="h-9 px-2.5 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-[#8B91A0]">Limit / min</span>
                  <input
                    type="number"
                    min={1}
                    max={600}
                    value={rateLimitPerMin}
                    disabled={!isAdmin}
                    onChange={(e) => setRateLimitPerMin(Number(e.target.value) || 30)}
                    className="h-9 px-2.5 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-[#8B91A0]">Cache (sec)</span>
                  <input
                    type="number"
                    min={0}
                    max={3600}
                    value={cacheTtlSeconds}
                    disabled={!isAdmin}
                    onChange={(e) => setCacheTtlSeconds(Number(e.target.value) || 0)}
                    className="h-9 px-2.5 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 text-xs">
                <span className="text-[#8B91A0]">Admin Notes</span>
                <textarea
                  rows={2}
                  value={notes}
                  disabled={!isAdmin}
                  onChange={(e) => setNotes(e.target.value)}
                  className="p-2.5 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60 resize-none"
                />
              </label>

              {isAdmin && (
                <button
                  type="submit"
                  disabled={saving}
                  className="self-start inline-flex items-center gap-1.5 px-4 h-9 rounded-xl bg-[#0A84FF] hover:bg-[#0A84FF]/90 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? "Saving..." : "Save Configuration"}
                </button>
              )}
            </form>
          ) : (
            <form onSubmit={handleSaveCreds} className="flex flex-col gap-3.5">
              <div className="rounded-xl bg-[#10131B] border border-[#31353D] p-3 text-xs text-[#C0C6D6] flex items-start gap-2.5">
                <KeyRound className="w-4 h-4 text-[#0A84FF] shrink-0 mt-0.5" />
                <span>
                  Secrets are write-only and encrypted on the server before storage. Raw API keys and OAuth tokens are never returned to the browser.
                </span>
              </div>

              {credMeta && (
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className="px-2.5 py-1 rounded-lg bg-[#10131B] border border-[#31353D] text-[#C0C6D6]">
                    API Key: {credMeta.hasApiKey ? `Configured (${credMeta.apiKeyHint})` : "Not set"}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#10131B] border border-[#31353D] text-[#C0C6D6]">
                    OAuth: {credMeta.hasOAuthToken ? `Configured (${credMeta.oauthHint})` : "Not set"}
                  </span>
                </div>
              )}

              <label className="flex flex-col gap-1 text-xs">
                <span className="text-[#8B91A0]">API Key (leave blank to keep existing)</span>
                <input
                  type="password"
                  value={apiKeyInput}
                  disabled={!isAdmin}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Paste API key..."
                  className="h-9 px-3 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-[#8B91A0]">Query Param Name (optional)</span>
                  <input
                    type="text"
                    value={queryParamName}
                    disabled={!isAdmin}
                    onChange={(e) => setQueryParamName(e.target.value)}
                    placeholder="e.g. api_key"
                    className="h-9 px-3 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-[#8B91A0]">Auth Header Name (optional)</span>
                  <input
                    type="text"
                    value={authHeaderName}
                    disabled={!isAdmin}
                    onChange={(e) => setAuthHeaderName(e.target.value)}
                    placeholder="e.g. X-API-Key"
                    className="h-9 px-3 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 text-xs">
                <span className="text-[#8B91A0]">OAuth Access Token (Bearer, optional)</span>
                <input
                  type="password"
                  value={oauthInput}
                  disabled={!isAdmin}
                  onChange={(e) => setOauthInput(e.target.value)}
                  placeholder="Paste OAuth token..."
                  className="h-9 px-3 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-[#8B91A0]">Custom Header Name</span>
                  <input
                    type="text"
                    value={customHeaderName}
                    disabled={!isAdmin}
                    onChange={(e) => setCustomHeaderName(e.target.value)}
                    placeholder="e.g. X-Custom-Auth"
                    className="h-9 px-3 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-[#8B91A0]">Custom Header Value</span>
                  <input
                    type="password"
                    value={customHeaderValue}
                    disabled={!isAdmin}
                    onChange={(e) => setCustomHeaderValue(e.target.value)}
                    placeholder="Secret value..."
                    className="h-9 px-3 rounded-xl bg-[#10131B] border border-[#31353D] text-[#E0E2ED] disabled:opacity-60"
                  />
                </label>
              </div>

              {isAdmin && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl bg-[#0A84FF] hover:bg-[#0A84FF]/90 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? "Encrypting..." : "Save Credentials"}
                  </button>
                  {(credMeta?.hasApiKey || credMeta?.hasOAuthToken || credMeta?.hasCustomHeader) && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleClearCreds()}
                      className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-medium text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Clear Secrets
                    </button>
                  )}
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
