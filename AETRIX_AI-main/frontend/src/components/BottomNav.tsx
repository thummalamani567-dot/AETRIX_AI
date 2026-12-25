import React from "react";
import { Home, Cloud, LayoutGrid } from "lucide-react";

export type BottomNavTab = "home" | "cloud" | "apps";

interface BottomNavProps {
  active: BottomNavTab;
  onNavigate: (path: string) => void;
}

/**
 * Minimal 3-icon bottom navigation bar matching the "Meet Your Dot" reference:
 * Home (Chat) · Cloud pill (Library / Neural Cloud) · Grid (AI Features).
 */
export default function BottomNav({ active, onNavigate }: BottomNavProps) {
  const itemClass = (isActive: boolean) =>
    `flex items-center justify-center transition-all duration-200 cursor-pointer ${
      isActive
        ? "w-16 h-10 rounded-full bg-[#F1F4F8] text-[#111827] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]"
        : "w-14 h-10 rounded-full text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC]"
    }`;

  return (
    <nav
      className="w-full shrink-0 bg-white/95 backdrop-blur-xl border-t border-slate-900/[0.04] px-6 pt-2 pb-safe flex items-center justify-center z-30"
      aria-label="Primary navigation"
    >
      <div className="w-full max-w-sm flex items-center justify-around">
        <button
          type="button"
          onClick={() => onNavigate("/chat")}
          className={itemClass(active === "home")}
          title="Home"
          aria-label="Home"
        >
          <Home className="w-5 h-5" strokeWidth={active === "home" ? 2.4 : 1.85} />
        </button>

        <button
          type="button"
          onClick={() => onNavigate("/library")}
          className={itemClass(active === "cloud")}
          title="Neural Cloud & Library"
          aria-label="Cloud Library"
        >
          <Cloud
            className="w-5 h-5"
            strokeWidth={active === "cloud" ? 0 : 1.85}
            fill={active === "cloud" ? "#111827" : "none"}
          />
        </button>

        <button
          type="button"
          onClick={() => onNavigate("/features")}
          className={itemClass(active === "apps")}
          title="AI Features"
          aria-label="AI Features"
        >
          <LayoutGrid className="w-5 h-5" strokeWidth={active === "apps" ? 2.4 : 1.85} />
        </button>
      </div>
    </nav>
  );
}
