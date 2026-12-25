import React from "react";
import { motion } from "motion/react";

interface AetrixDotOrbProps {
  size?: "sm" | "md" | "lg" | "hero";
  state?: "idle" | "thinking";
  onClick?: () => void;
  className?: string;
}

const SIZE_MAP = {
  sm: { outer: "w-14 h-14", core: "w-10 h-10", halo: "w-20 h-20" },
  md: { outer: "w-24 h-24", core: "w-16 h-16", halo: "w-32 h-32" },
  lg: { outer: "w-36 h-36", core: "w-24 h-24", halo: "w-48 h-48" },
  hero: { outer: "w-48 h-48 sm:w-56 sm:h-56", core: "w-36 h-36 sm:w-44 sm:h-44", halo: "w-72 h-72 sm:w-80 sm:h-80" },
};

/**
 * Signature luminous "Meet Your Dot" floating orb — replaces the static placeholder
 * with a living, glowing pearl-and-azure AI companion sphere.
 */
export default function AetrixDotOrb({
  size = "hero",
  state = "idle",
  onClick,
  className = "",
}: AetrixDotOrbProps) {
  const s = SIZE_MAP[size];

  return (
    <motion.div
      onClick={onClick}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
      className={`relative flex items-center justify-center select-none ${onClick ? "cursor-pointer" : ""} ${s.outer} ${className}`}
      aria-label="AETRIX AI Dot Orb"
    >
      {/* Wide soft white + sky-blue atmospheric bloom matching the Meet Your Dot reference */}
      <div
        className={`absolute rounded-full pointer-events-none dot-orb-halo ${s.halo}`}
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.72) 38%, rgba(168,215,255,0.35) 62%, rgba(0,127,255,0) 78%)",
          filter: "blur(18px)",
        }}
      />

      {/* Secondary rotating subtle shimmer ring while thinking */}
      {state === "thinking" && (
        <div
          className={`absolute rounded-full pointer-events-none dot-orb-spin ${s.outer}`}
          style={{
            background:
              "conic-gradient(from 0deg, rgba(0,127,255,0.0), rgba(0,127,255,0.55), rgba(255,255,255,0.9), rgba(0,127,255,0.0))",
            filter: "blur(10px)",
          }}
        />
      )}

      {/* Main luminous pearl sphere */}
      <div
        className={`relative rounded-full dot-orb-float flex items-center justify-center overflow-hidden ${s.core}`}
        style={{
          background:
            "radial-gradient(circle at 32% 28%, #FFFFFF 0%, #F2F7FF 30%, #D9EAFE 58%, #B2D6FF 82%, #7CB9FF 100%)",
          boxShadow:
            "0 0 42px rgba(255,255,255,0.95), 0 0 80px rgba(255,255,255,0.65), inset 0 -14px 28px rgba(0,127,255,0.18), inset 0 10px 24px rgba(255,255,255,0.95)",
        }}
      >
        {/* Crisp glossy highlight */}
        <div
          className="absolute top-[12%] left-[18%] w-[44%] h-[30%] rounded-full pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 75%)",
            transform: "rotate(-20deg)",
          }}
        />

        {/* Delicate inner glowing core dot */}
        <div
          className="rounded-full transition-all duration-500"
          style={{
            width: size === "sm" ? "10px" : size === "md" ? "16px" : size === "lg" ? "22px" : "30px",
            height: size === "sm" ? "10px" : size === "md" ? "16px" : size === "lg" ? "22px" : "30px",
            background:
              state === "thinking"
                ? "radial-gradient(circle, #FFFFFF 0%, #007FFF 70%, #0058CC 100%)"
                : "radial-gradient(circle, #FFFFFF 0%, #64B8FF 55%, #007FFF 100%)",
            boxShadow:
              state === "thinking"
                ? "0 0 28px rgba(0,127,255,0.85), 0 0 50px rgba(0,127,255,0.45)"
                : "0 0 18px rgba(0,127,255,0.45)",
          }}
        />
      </div>
    </motion.div>
  );
}
