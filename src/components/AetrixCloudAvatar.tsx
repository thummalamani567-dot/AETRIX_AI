import React, { useEffect, useId, useState } from "react";
import { motion, AnimatePresence } from "motion/react";

export type CloudMood = "idle" | "greeting" | "happy" | "thinking";

export type CloudTint = "blue" | "cobalt" | "sky" | "indigo" | "teal";

const TINT_STOPS: Record<
  CloudTint,
  { highlight: string; mid: string; deep: string; rim: string; glow: string }
> = {
  blue: {
    highlight: "#84C5FF",
    mid: "#2B95FF",
    deep: "#0A64E0",
    rim: "#0046B3",
    glow: "rgba(10, 132, 255, 0.30)",
  },
  sky: {
    highlight: "#B3E5FF",
    mid: "#3EB0FF",
    deep: "#0A84FF",
    rim: "#005EC4",
    glow: "rgba(62, 176, 255, 0.30)",
  },
  cobalt: {
    highlight: "#8AB8FF",
    mid: "#1E6BFF",
    deep: "#0044CC",
    rim: "#002F94",
    glow: "rgba(30, 107, 255, 0.32)",
  },
  indigo: {
    highlight: "#B2C0FF",
    mid: "#4D6EFF",
    deep: "#2741C9",
    rim: "#182A8F",
    glow: "rgba(77, 110, 255, 0.30)",
  },
  teal: {
    highlight: "#94E8FA",
    mid: "#19B6DE",
    deep: "#0282B3",
    rim: "#005678",
    glow: "rgba(25, 182, 222, 0.30)",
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
 * Signature soft 3D blue cloud companion that works cleanly in both Light and Dark themes.
 */
export function AetrixCloudAvatar({
  size = 136,
  mood = "idle",
  tint = "blue",
  className = "",
  floating = true,
}: AetrixCloudAvatarProps) {
  const uid = useId().replace(/:/g, "");
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    if (mood === "happy") return;
    let blinkTimeout: ReturnType<typeof setTimeout>;
    const scheduleBlink = () => {
      const wait = 2600 + Math.random() * 2600;
      blinkTimeout = setTimeout(() => {
        setIsBlinking(true);
        setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 160);
      }, wait);
    };
    scheduleBlink();
    return () => clearTimeout(blinkTimeout);
  }, [mood]);

  const showClosedEyes = mood === "happy" || isBlinking;
  const eyeOffsetY = mood === "thinking" ? -3 : 0;
  const palette = TINT_STOPS[tint];

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
      animate={
        floating
          ? {
              y: mood === "thinking" ? [0, -7, 0] : [0, -5, 0],
              scale: mood === "thinking" ? [1, 1.03, 1] : [1, 1.015, 1],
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
      <svg
        viewBox="0 0 180 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full relative z-10"
        style={{ filter: `drop-shadow(0 14px 24px ${palette.glow})` }}
        aria-label="Aetrix blue cloud companion"
      >
        <defs>
          <radialGradient id={`cloud-body-${uid}`} cx="42%" cy="24%" r="78%">
            <stop offset="0%" stopColor={palette.highlight} />
            <stop offset="45%" stopColor={palette.mid} />
            <stop offset="85%" stopColor={palette.deep} />
            <stop offset="100%" stopColor={palette.rim} />
          </radialGradient>
          <radialGradient id={`cloud-top-${uid}`} cx="44%" cy="26%" r="70%">
            <stop offset="0%" stopColor="#CBEBFF" />
            <stop offset="32%" stopColor={palette.highlight} />
            <stop offset="82%" stopColor={palette.mid} />
            <stop offset="100%" stopColor={palette.deep} />
          </radialGradient>
          <radialGradient id={`cloud-shine-${uid}`} cx="50%" cy="20%" r="46%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g>
          <circle cx="90" cy="46" r="33" fill={`url(#cloud-top-${uid})`} />
          <circle cx="123" cy="57" r="28" fill={`url(#cloud-top-${uid})`} />
          <circle cx="57" cy="57" r="28" fill={`url(#cloud-top-${uid})`} />
          <circle cx="133" cy="90" r="29" fill={`url(#cloud-body-${uid})`} />
          <circle cx="47" cy="90" r="29" fill={`url(#cloud-body-${uid})`} />
          <circle cx="110" cy="113" r="28" fill={`url(#cloud-body-${uid})`} />
          <circle cx="70" cy="113" r="28" fill={`url(#cloud-body-${uid})`} />
          <circle cx="90" cy="83" r="47" fill={`url(#cloud-body-${uid})`} />
          <ellipse cx="90" cy="45" rx="44" ry="20" fill={`url(#cloud-shine-${uid})`} />
        </g>

        <g transform={`translate(0, ${eyeOffsetY})`}>
          {showClosedEyes ? (
            <>
              <path
                d={mood === "happy" ? "M 66 80 Q 75 90 84 80" : "M 67 82 Q 75 86 83 82"}
                stroke="#FFFFFF"
                strokeWidth="5.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={mood === "happy" ? "M 96 80 Q 105 90 114 80" : "M 97 82 Q 105 86 113 82"}
                stroke="#FFFFFF"
                strokeWidth="5.5"
                strokeLinecap="round"
                fill="none"
              />
            </>
          ) : (
            <>
              <rect x="68" y="69" width="13.5" height="23" rx="6.75" fill="#FFFFFF" />
              <rect x="98.5" y="69" width="13.5" height="23" rx="6.75" fill="#FFFFFF" />
            </>
          )}
        </g>
      </svg>
    </motion.div>
  );
}

/**
 * AetrixCloudMark
 * Compact cloud silhouette mark for headers, chat messages, and navigation.
 */
export function AetrixCloudMark({
  className = "w-6 h-6",
  variant = "blue",
}: {
  className?: string;
  variant?: "dark" | "light" | "blue";
}) {
  const fillColor =
    variant === "light" ? "#FFFFFF" : variant === "dark" ? "#181C23" : "#0A84FF";
  const eyeColor = variant === "light" ? "#0A84FF" : "#FFFFFF";

  return (
    <svg
      viewBox="0 0 36 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <circle cx="18" cy="10.2" r="6.6" fill={fillColor} />
      <circle cx="11.4" cy="12.8" r="5.6" fill={fillColor} />
      <circle cx="24.6" cy="12.8" r="5.6" fill={fillColor} />
      <circle cx="9.8" cy="19.6" r="6.1" fill={fillColor} />
      <circle cx="26.2" cy="19.6" r="6.1" fill={fillColor} />
      <circle cx="14.4" cy="22.8" r="5.9" fill={fillColor} />
      <circle cx="21.6" cy="22.8" r="5.9" fill={fillColor} />
      <circle cx="18" cy="17.5" r="8.6" fill={fillColor} />
      <rect x="13.4" y="14.2" width="2.9" height="5.3" rx="1.45" fill={eyeColor} />
      <rect x="19.7" y="14.2" width="2.9" height="5.3" rx="1.45" fill={eyeColor} />
    </svg>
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
