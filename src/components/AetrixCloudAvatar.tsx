import React from "react";
import { motion, AnimatePresence } from "motion/react";

export type CloudMood = "idle" | "greeting" | "happy" | "thinking";

export type CloudTint = "blue" | "cobalt" | "sky" | "indigo" | "teal";

export const AETRIX_LOGO_SRC = "/assets/aistudio/11596_45797df2.png";

const TINT_HUE_FILTER: Record<CloudTint, string> = {
  blue: "none",
  sky: "hue-rotate(-14deg) brightness(1.06)",
  cobalt: "hue-rotate(12deg) saturate(1.12)",
  indigo: "hue-rotate(34deg) saturate(1.05)",
  teal: "hue-rotate(-32deg) saturate(1.08)",
};

const TINT_STOPS: Record<
  CloudTint,
  { highlight: string; mid: string; deep: string; rim: string; glow: string }
> = {
  blue: {
    highlight: "#84C5FF",
    mid: "#2B95FF",
    deep: "#0A64E0",
    rim: "#0046B3",
    glow: "rgba(10, 132, 255, 0.34)",
  },
  sky: {
    highlight: "#B3E5FF",
    mid: "#3EB0FF",
    deep: "#0A84FF",
    rim: "#005EC4",
    glow: "rgba(62, 176, 255, 0.34)",
  },
  cobalt: {
    highlight: "#8AB8FF",
    mid: "#1E6BFF",
    deep: "#0044CC",
    rim: "#002F94",
    glow: "rgba(30, 107, 255, 0.36)",
  },
  indigo: {
    highlight: "#B2C0FF",
    mid: "#4D6EFF",
    deep: "#2741C9",
    rim: "#182A8F",
    glow: "rgba(77, 110, 255, 0.34)",
  },
  teal: {
    highlight: "#94E8FA",
    mid: "#19B6DE",
    deep: "#0282B3",
    rim: "#005678",
    glow: "rgba(25, 182, 222, 0.34)",
  },
};

interface AetrixCloudAvatarProps {
  size?: number;
  mood?: CloudMood;
  tint?: CloudTint;
  className?: string;
  floating?: boolean;
}

/**
 * AetrixCloudAvatar
 * Signature Aetrix AI app logo rendered with subtle breathing motion and glow.
 */
export function AetrixCloudAvatar({
  size = 136,
  mood = "idle",
  tint = "blue",
  className = "",
  floating = true,
}: AetrixCloudAvatarProps) {
  const palette = TINT_STOPS[tint];
  const hueFilter = TINT_HUE_FILTER[tint];

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
      animate={
        floating
          ? {
              y: mood === "thinking" ? [0, -7, 0] : [0, -5, 0],
              scale: mood === "thinking" ? [1, 1.03, 1] : [1, 1.018, 1],
            }
          : undefined
      }
      transition={
        floating
          ? {
              duration: mood === "thinking" ? 1.8 : 3.6,
              repeat: Infinity,
              ease: "easeInOut",
            }
          : undefined
      }
    >
      <img
        src={AETRIX_LOGO_SRC}
        alt="Aetrix AI logo"
        draggable={false}
        className="w-full h-full object-contain"
        style={{
          filter:
            hueFilter !== "none"
              ? `${hueFilter} drop-shadow(0 12px 24px ${palette.glow})`
              : `drop-shadow(0 12px 24px ${palette.glow})`,
        }}
      />
    </motion.div>
  );
}

/**
 * AetrixCloudMark
 * Compact transparent app logo mark for headers, chat messages, and navigation.
 */
export function AetrixCloudMark({
  className = "w-6 h-6",
}: {
  className?: string;
  variant?: "dark" | "light" | "blue";
}) {
  return (
    <img
      src={AETRIX_LOGO_SRC}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}

/**
 * AetrixThoughtBubble
 * Crisp sky-blue floating thought bubble placed above the cloud companion.
 */
export function AetrixThoughtBubble({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-start select-none ${className}`}>
      <AnimatePresence mode="wait">
        <motion.div
          key={text}
          initial={{ opacity: 0, y: 8, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.95 }}
          transition={{ duration: 0.32, ease: [0.2, 0, 0, 1] }}
          className="relative px-4 py-2 rounded-2xl bg-[#0A84FF] text-white text-xs sm:text-[13px] font-medium shadow-[0_8px_22px_rgba(10,132,255,0.38)] whitespace-nowrap"
        >
          {text}
        </motion.div>
      </AnimatePresence>
      <div className="flex flex-col items-center ml-10 mt-1 gap-1 pointer-events-none">
        <span className="w-2.5 h-2.5 rounded-full bg-[#0A84FF]/95 shadow-sm" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#0A84FF]/80 ml-2" />
      </div>
    </div>
  );
}
