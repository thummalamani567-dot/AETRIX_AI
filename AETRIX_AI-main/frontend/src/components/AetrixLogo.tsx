import React from "react";

interface AetrixLogoProps {
  variant?: "dark" | "light";
  compact?: boolean;
}

/**
 * Clean minimal AETRIX AI mark aligned with the "Meet Your Dot" sky-blue & white system.
 */
export default function AetrixLogo({ variant = "dark", compact = false }: AetrixLogoProps) {
  const isLightText = variant === "light";

  return (
    <div className="flex flex-col items-center justify-center select-none" id="aetrix-logo-container">
      {/* Minimal luminous orb mark */}
      <div
        className={`relative flex items-center justify-center rounded-full ${
          compact ? "w-12 h-12" : "w-16 h-16"
        }`}
        style={{
          background: isLightText
            ? "radial-gradient(circle at 30% 28%, #FFFFFF 0%, #EAF4FF 55%, #B8DCFF 100%)"
            : "radial-gradient(circle at 30% 28%, #65BAFF 0%, #007FFF 68%, #005CD1 100%)",
          boxShadow: isLightText
            ? "0 0 28px rgba(255,255,255,0.85), inset 0 -6px 14px rgba(0,127,255,0.18)"
            : "0 10px 28px rgba(0,127,255,0.32), inset 0 4px 12px rgba(255,255,255,0.45)",
        }}
        id="logo-icon-wrapper"
      >
        <div
          className={`rounded-full ${compact ? "w-3.5 h-3.5" : "w-4.5 h-4.5"}`}
          style={{
            background: isLightText
              ? "radial-gradient(circle, #FFFFFF 0%, #007FFF 100%)"
              : "#FFFFFF",
            boxShadow: isLightText
              ? "0 0 12px rgba(0,127,255,0.55)"
              : "0 0 12px rgba(255,255,255,0.9)",
          }}
        />
      </div>

      {/* Wordmark */}
      {!compact && (
        <>
          <h1
            className={`text-xl font-bold tracking-[0.26em] mt-3.5 uppercase text-center font-display ${
              isLightText ? "text-white" : "text-[#0F172A]"
            }`}
            id="aetrix-logo-heading"
          >
            Aetrix{" "}
            <span className={isLightText ? "text-white/90" : "text-[#007FFF]"}>
              AI
            </span>
          </h1>
          <span
            className={`text-[10px] tracking-[0.22em] font-medium uppercase mt-1 ${
              isLightText ? "text-white/80" : "text-[#64748B]"
            }`}
            id="aetrix-logo-tagline"
          >
            Your Intelligent Dot
          </span>
        </>
      )}
    </div>
  );
}
