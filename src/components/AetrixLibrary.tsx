import React from "react";
import { motion } from "motion/react";
import { AetrixCloudAvatar, AetrixCloudMark } from "./AetrixCloudAvatar";
import BottomNav from "./BottomNav";

interface AetrixLibraryProps {
  onBack?: () => void;
  onOpenHome?: () => void;
  onOpenCloud?: () => void;
  addToast?: (message: string, type?: "success" | "error" | "info") => void;
}

/**
 * Clean, empty Library page in dark theme only with no theme toggle symbols.
 */
export default function AetrixLibrary({
  onBack,
  onOpenHome,
  onOpenCloud,
}: AetrixLibraryProps) {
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
      className="w-full h-[100dvh] max-h-[100dvh] bg-[#10131B] text-[#E0E2ED] font-sans flex flex-col overflow-hidden relative"
      id="aetrix-library-screen"
    >
      <div className="fixed inset-x-0 top-0 h-[38vh] pointer-events-none aetrix-sky-soft z-0" />

      <header className="h-[64px] shrink-0 px-5 sm:px-6 flex items-center justify-between relative z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#1C2027] border border-[#31353D] flex items-center justify-center">
            <AetrixCloudMark className="w-5 h-5" variant="blue" />
          </div>
          <span className="font-display text-[17px] tracking-tight text-[#E0E2ED]">
            Library
          </span>
        </div>
        <div className="w-9 h-9" aria-hidden="true" />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
          className="flex flex-col items-center max-w-xs"
          id="library-empty-state"
        >
          <AetrixCloudAvatar size={120} mood="idle" tint="blue" floating={true} />
          <h1 className="font-display text-[24px] sm:text-[26px] tracking-tight text-[#E0E2ED] mt-5">
            Your library is empty
          </h1>
          <p className="text-[14px] text-[#C0C6D6] mt-2 leading-relaxed">
            Items you save will appear here.
          </p>
        </motion.div>
      </main>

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
