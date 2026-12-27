import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowLeft,
  FolderKanban,
  Globe,
  LayoutDashboard,
  RefreshCw,
  Settings2,
  ShieldAlert,
} from "lucide-react";
import { auth as fbAuth } from "../../firebase";
import {
  fetchApiAnalytics,
  fetchApiCategories,
  fetchApiOverview,
  triggerRepoSync,
  type ApiOverviewResponse,
} from "../../services/apiHubService";
import type { ApiAnalyticsSummary, ApiCategory, ApiHubConfig } from "../../types/apiHub";
import ApiOverviewTab from "./ApiOverviewTab";
import ApiCatalogTab, { type CatalogInitialFilters } from "./ApiCatalogTab";
import ApiCategoriesTab from "./ApiCategoriesTab";
import ApiAnalyticsTab from "./ApiAnalyticsTab";
import ApiHubSettingsTab from "./ApiHubSettingsTab";
import ApiDetailModal from "./ApiDetailModal";

const ADMIN_EMAIL = "manithummala567@gmail.com";

type HubTab = "overview" | "catalog" | "categories" | "analytics" | "settings";

export default function AetrixApiHub({
  onBack,
  onOpenLogin,
  addToast,
}: {
  onBack: () => void;
  onOpenLogin?: () => void;
  addToast: (message: string, type?: "success" | "info" | "error") => void;
}) {
  const [tab, setTab] = useState<HubTab>("overview");
  const [overview, setOverview] = useState<ApiOverviewResponse | null>(null);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [analytics, setAnalytics] = useState<ApiAnalyticsSummary | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [catalogFilters, setCatalogFilters] = useState<CatalogInitialFilters | undefined>(undefined);
  const [selectedApiId, setSelectedApiId] = useState<string | null>(null);

  const currentUser = fbAuth.currentUser;
  const isAdmin = Boolean(
    currentUser?.emailVerified && currentUser?.email?.toLowerCase() === ADMIN_EMAIL
  );

  const [overviewUnavailable, setOverviewUnavailable] = useState(false);

  const loadOverviewAndCategories = useCallback(async () => {
    try {
      const [ov, cats] = await Promise.all([fetchApiOverview(), fetchApiCategories()]);
      setOverview(ov);
      setCategories(cats);
      setOverviewUnavailable(false);
    } catch (err: any) {
      console.warn("[API Hub] Background overview load failed:", err);
      setOverviewUnavailable(true);
    }
  }, []);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const res = await fetchApiAnalytics();
      setAnalytics(res);
    } catch (err: any) {
      console.warn("[API Hub] Background analytics load failed:", err);
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverviewAndCategories();
  }, [loadOverviewAndCategories]);

  useEffect(() => {
    if (tab === "analytics") {
      void loadAnalytics();
    }
  }, [tab, loadAnalytics]);

  const handleSync = async () => {
    if (!isAdmin) {
      addToast("Sign in with the verified admin Google account to sync the repository.", "info");
      return;
    }
    setIsSyncing(true);
    try {
      const res = await triggerRepoSync();
      if (res.ok) {
        addToast(
          `Synced ${res.total.toLocaleString()} APIs (+${res.added} new, ${res.updated} updated).`,
          "success"
        );
      } else {
        addToast(res.error || "Sync could not reach GitHub.", "error");
      }
      await loadOverviewAndCategories();
      if (tab === "analytics") await loadAnalytics();
    } catch (err: any) {
      addToast(err?.message || "Repository sync failed.", "error");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleConfigSaved = (cfg: ApiHubConfig) => {
    setOverview((prev) => (prev ? { ...prev, config: cfg } : prev));
  };

  const tabs: Array<{ id: HubTab; label: string; icon: React.ReactNode }> = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
    { id: "catalog", label: "All APIs", icon: <Globe className="w-3.5 h-3.5" /> },
    { id: "categories", label: "Categories", icon: <FolderKanban className="w-3.5 h-3.5" /> },
    { id: "analytics", label: "Analytics", icon: <Activity className="w-3.5 h-3.5" /> },
    { id: "settings", label: "Settings", icon: <Settings2 className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-40 bg-[#10131B] text-[#E0E2ED] flex flex-col overflow-hidden">
      {/* Header */}
      <header className="shrink-0 px-4 sm:px-6 pt-3 pb-3 border-b border-[#31353D] bg-[#10131B]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 rounded-full bg-[#1C2027] hover:bg-[#262A32] border border-[#31353D] flex items-center justify-center text-[#E0E2ED] cursor-pointer shrink-0"
              aria-label="Back to chat"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#E0E2ED] truncate">
                Universal API Hub
              </h1>
              <p className="text-[11px] text-[#8B91A0] truncate">
                AETRIX AI Gateway & Public APIs Registry
              </p>
            </div>
          </div>

          {isAdmin && (
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void handleSync()}
              className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-[#0A84FF] hover:bg-[#0A84FF]/90 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">{isSyncing ? "Syncing..." : "Sync Repo"}</span>
            </button>
          )}
        </div>

        {/* Navigation tabs */}
        <div className="max-w-6xl mx-auto mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 h-8 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                tab === t.id
                  ? "bg-[#0A84FF] text-white"
                  : "bg-[#181C23] text-[#C0C6D6] hover:bg-[#262A32] border border-[#31353D]"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 pt-4">
        <div className="max-w-6xl mx-auto flex flex-col gap-4">
          {!isAdmin && (
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-2.5 text-xs text-amber-200">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <span>
                  Viewing in read-only mode. Sign in with the verified admin Google account to enable/disable APIs, sync from GitHub, or manage encrypted API keys.
                </span>
              </div>
              {onOpenLogin && (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="self-start sm:self-center px-3 h-8 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-medium text-amber-100 whitespace-nowrap cursor-pointer"
                >
                  Admin Sign In
                </button>
              )}
            </div>
          )}

          {tab === "overview" && (
            <ApiOverviewTab
              overview={overview}
              unavailable={overviewUnavailable}
              isSyncing={isSyncing}
              isAdmin={isAdmin}
              onRetry={() => void loadOverviewAndCategories()}
              onSync={() => void handleSync()}
              onOpenCatalog={(filters) => {
                setCatalogFilters(filters);
                setTab("catalog");
              }}
              onOpenCategory={(categoryId) => {
                setCatalogFilters({ categoryId, enabled: "all", executableOnly: false });
                setTab("catalog");
              }}
              onOpenAnalytics={() => setTab("analytics")}
            />
          )}

          {tab === "catalog" && (
            <ApiCatalogTab
              categories={categories}
              initialFilters={catalogFilters}
              isAdmin={isAdmin}
              onSelectApi={(id) => setSelectedApiId(id)}
              onNotify={addToast}
              onDataChanged={() => void loadOverviewAndCategories()}
            />
          )}

          {tab === "categories" && (
            <ApiCategoriesTab
              categories={categories}
              onSelectCategory={(categoryId) => {
                setCatalogFilters({ categoryId, enabled: "all", executableOnly: false });
                setTab("catalog");
              }}
            />
          )}

          {tab === "analytics" && (
            <ApiAnalyticsTab
              analytics={analytics}
              loading={analyticsLoading}
              onRefresh={() => void loadAnalytics()}
            />
          )}

          {tab === "settings" && (
            <ApiHubSettingsTab
              config={overview?.config || null}
              isAdmin={isAdmin}
              isSyncing={isSyncing}
              onSync={() => void handleSync()}
              onSaved={handleConfigSaved}
              onNotify={addToast}
            />
          )}
        </div>
      </main>

      {selectedApiId && (
        <ApiDetailModal
          apiId={selectedApiId}
          isAdmin={isAdmin}
          onClose={() => setSelectedApiId(null)}
          onNotify={addToast}
          onChanged={() => {
            void loadOverviewAndCategories();
            if (tab === "analytics") void loadAnalytics();
          }}
        />
      )}
    </div>
  );
}
