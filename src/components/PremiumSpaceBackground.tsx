import React from "react";

/**
 * Ambient dual-theme background canvas with subtle sky-blue bloom.
 */
export default function PremiumSpaceBackground() {
  return (
    <div
      className="absolute inset-0 z-0 overflow-hidden bg-white dark:bg-[#10131B] pointer-events-none select-none transition-colors duration-200"
      id="aetrix-ambient-bg-canvas"
    >
      <div className="absolute inset-x-0 top-0 h-[72%] aetrix-sky-bloom" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/25 to-white dark:via-[#10131B]/30 dark:to-[#10131B]" />
    </div>
  );
}
