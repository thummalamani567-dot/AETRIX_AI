import React from "react";
import { Sun, Moon } from "lucide-react";
import { motion } from "motion/react";
import { useTheme } from "../context/ThemeContext";
import { AetrixCloudAvatar, AetrixCloudMark } from "./AetrixCloudAvatar";
import BottomNav from "./BottomNav";

interface AetrixLibraryProps {
  onBack?: () => void;
  onOpenHome?: () => void;
  onOpenCloud?: () => void;
  addToast?: (message: string, type?: "success" | "error" | "info") => void;
}

/**
 * Clean, empty Library page supporting Light & Dark themes with 3-section BottomNav.
 */
export default function AetrixLibrary({
  onBack,
  onOpenHome,
  onOpenCloud,
}: AetrixLibraryProps) {
  const { theme, toggleTheme } = useTheme();

  const handleGoHome = () => {
    if (onOpenHome) onOpenHome();
    else if (onBack) onBack();
  };

  const handleGoCloud = () => {
    if (onOpenCloud) onOpenCloud();
    else if (onBack) onBack();
  };

  return (
    <div
      className="w-full h-[100dvh] max-h-[100dvh] bg-white dark:bg-[#10131B] text-[#181C23] dark:text-[#E0E2ED] font-sans flex flex-col overflow-hidden relative transition-colors duration-200"
      id="aetrix-library-screen"
    >
      {/* Subtle Sky Bloom */}
      <div className="fixed inset-x-0 top-0 h-[38vh] pointer-events-none aetrix-sky-soft z-0" />

      {/* Minimal Top Bar */}
      <header className="h-[64px] shrink-0 px-5 sm:px-6 flex items-center justify-between relative z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] flex items-center justify-center">
            <AetrixCloudMark className="w-5 h-5" variant="blue" />
          </div>
          <span className="font-display text-[17px] tracking-tight text-[#181C23] dark:text-[#E0E2ED]">
            Library
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          id="library-theme-toggle"
          className="w-10 h-10 rounded-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] flex items-center justify-center text-[#181C23] dark:text-[#E0E2ED] hover:bg-[#EBEDF8] dark:hover:bg-[#262A32] transition-colors cursor-pointer"
        >
          {theme === "dark" ? (
            <Sun className="w-[18px] h-[18px]" />
          ) : (
            <Moon className="w-[18px] h-[18px]" />
          )}
        </button>
      </header>

      {/* Clean Empty State */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
          className="flex flex-col items-center max-w-xs"
          id="library-empty-state"
        >
          <AetrixCloudAvatar size={120} mood="idle" tint="blue" floating={true} />
          <h1 className="font-display text-[24px] sm:text-[26px] tracking-tight text-[#181C23] dark:text-[#E0E2ED] mt-5">
            Your library is empty
          </h1>
          <p className="text-[14px] text-[#5B5E67] dark:text-[#C0C6D6] mt-2 leading-relaxed">
            Items you save will appear here.
          </p>
        </motion.div>
      </main>

      {/* Bottom 3-Section Navigation */}
      <BottomNav
        activeTab="library"
        onSelectTab={(tab) => {
          if (tab === "home") handleGoHome();
          else if (tab === "cloud") handleGoCloud();
        }}
      />
    </div>
  );
}
