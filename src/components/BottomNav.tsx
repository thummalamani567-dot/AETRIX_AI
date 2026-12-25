import React from "react";
import { Home, Cloud, BookOpen } from "lucide-react";

export type PrimaryTab = "home" | "cloud" | "library";

interface BottomNavProps {
  activeTab: PrimaryTab;
  onSelectTab: (tab: PrimaryTab) => void;
}

/**
 * Primary 3-section bottom navigation bar: Home · Cloud · Library
 * Supports both Light and Dark themes.
 */
export default function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="w-full shrink-0 bg-white/95 dark:bg-[#10131B]/95 backdrop-blur-md border-t border-[#E0E2ED]/70 dark:border-[#31353D]/70 px-5 py-2 relative z-30 transition-colors duration-200"
      id="aetrix-bottom-nav"
    >
      <div
        role="tablist"
        aria-label="Primary navigation"
        className="flex items-center justify-center gap-8 sm:gap-14 max-w-md mx-auto"
      >
        {/* Home Tab */}
        <button
          type="button"
          role="tab"
          id="tab-home"
          aria-selected={activeTab === "home"}
          aria-label="Home"
          tabIndex={activeTab === "home" ? 0 : -1}
          onClick={() => onSelectTab("home")}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[64px] min-h-[44px] px-3 py-1 rounded-full transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] ${
            activeTab === "home"
              ? "bg-[#F4F5F7] dark:bg-[#1C2027] text-[#0A84FF]"
              : "text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white hover:bg-[#F4F5F7]/70 dark:hover:bg-[#1C2027]/60"
          }`}
        >
          <Home
            className={`w-[21px] h-[21px] transition-transform duration-150 ${
              activeTab === "home" ? "scale-105 text-[#0A84FF]" : ""
            }`}
            strokeWidth={activeTab === "home" ? 2.2 : 1.75}
            fill={activeTab === "home" ? "currentColor" : "none"}
          />
          <span
            className={`text-[10px] leading-none font-medium tracking-tight ${
              activeTab === "home" ? "text-[#0A84FF] font-semibold" : "text-[#5B5E67] dark:text-[#C0C6D6]"
            }`}
          >
            Home
          </span>
        </button>

        {/* Cloud Tab */}
        <button
          type="button"
          role="tab"
          id="tab-cloud"
          aria-selected={activeTab === "cloud"}
          aria-label="Cloud"
          tabIndex={activeTab === "cloud" ? 0 : -1}
          onClick={() => onSelectTab("cloud")}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[64px] min-h-[44px] px-3 py-1 rounded-full transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] ${
            activeTab === "cloud"
              ? "bg-[#F4F5F7] dark:bg-[#1C2027] text-[#0A84FF]"
              : "text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white hover:bg-[#F4F5F7]/70 dark:hover:bg-[#1C2027]/60"
          }`}
        >
          <Cloud
            className={`w-[21px] h-[21px] transition-transform duration-150 ${
              activeTab === "cloud" ? "scale-105 text-[#0A84FF]" : ""
            }`}
            strokeWidth={activeTab === "cloud" ? 2.2 : 1.75}
            fill={activeTab === "cloud" ? "currentColor" : "none"}
          />
          <span
            className={`text-[10px] leading-none font-medium tracking-tight ${
              activeTab === "cloud" ? "text-[#0A84FF] font-semibold" : "text-[#5B5E67] dark:text-[#C0C6D6]"
            }`}
          >
            Cloud
          </span>
        </button>

        {/* Library Tab */}
        <button
          type="button"
          role="tab"
          id="tab-library"
          aria-selected={activeTab === "library"}
          aria-label="Library"
          tabIndex={activeTab === "library" ? 0 : -1}
          onClick={() => onSelectTab("library")}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[64px] min-h-[44px] px-3 py-1 rounded-full transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] ${
            activeTab === "library"
              ? "bg-[#F4F5F7] dark:bg-[#1C2027] text-[#0A84FF]"
              : "text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white hover:bg-[#F4F5F7]/70 dark:hover:bg-[#1C2027]/60"
          }`}
        >
          <BookOpen
            className={`w-[21px] h-[21px] transition-transform duration-150 ${
              activeTab === "library" ? "scale-105 text-[#0A84FF]" : ""
            }`}
            strokeWidth={activeTab === "library" ? 2.2 : 1.75}
          />
          <span
            className={`text-[10px] leading-none font-medium tracking-tight ${
              activeTab === "library" ? "text-[#0A84FF] font-semibold" : "text-[#5B5E67] dark:text-[#C0C6D6]"
            }`}
          >
            Library
          </span>
        </button>
      </div>
    </nav>
  );
}
