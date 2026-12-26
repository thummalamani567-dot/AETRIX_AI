import React from "react";
import type { ApiAuthType, ApiIntegrationStatus } from "../../types/apiHub";

export function ApiStatusBadge({ status }: { status: ApiIntegrationStatus }) {
  const map: Record<ApiIntegrationStatus, { label: string; cls: string; dot: string }> = {
    active: {
      label: "Active",
      cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
      dot: "bg-emerald-400",
    },
    degraded: {
      label: "Degraded",
      cls: "bg-amber-500/15 text-amber-300 border-amber-500/30",
      dot: "bg-amber-400",
    },
    offline: {
      label: "Offline",
      cls: "bg-rose-500/15 text-rose-300 border-rose-500/30",
      dot: "bg-rose-400",
    },
    untested: {
      label: "Untested",
      cls: "bg-slate-500/15 text-slate-300 border-slate-500/30",
      dot: "bg-slate-400",
    },
    disabled: {
      label: "Disabled",
      cls: "bg-zinc-600/20 text-zinc-400 border-zinc-600/40",
      dot: "bg-zinc-500",
    },
  };
  const cfg = map[status] || map.untested;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${cfg.cls}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function ApiAuthBadge({ authType }: { authType: ApiAuthType }) {
  const cls =
    authType === "No Auth"
      ? "bg-[#0A84FF]/15 text-[#7CC4FF] border-[#0A84FF]/30"
      : authType === "OAuth"
        ? "bg-purple-500/15 text-purple-300 border-purple-500/30"
        : authType === "apiKey"
          ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
          : "bg-[#262A32] text-[#C0C6D6] border-[#31353D]";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${cls}`}>
      {authType}
    </span>
  );
}
