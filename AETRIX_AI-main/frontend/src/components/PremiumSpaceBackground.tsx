import React from "react";

/**
 * Luminous sky-blue → crisp white ambient backdrop matching the "Meet Your Dot" design.
 */
export default function PremiumSpaceBackground() {
  return (
    <div
      className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none dot-sky-bg-soft"
      id="premium-space-bg"
    >
      {/* Soft luminous floating light clouds */}
      <div
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[540px] rounded-full opacity-45 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.65) 0%, rgba(168,215,255,0.25) 55%, rgba(0,127,255,0) 78%)",
        }}
      />
      <div
        className="absolute top-[22%] -left-24 w-[360px] h-[360px] rounded-full opacity-35 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(190,224,255,0.2) 70%, transparent 100%)",
        }}
      />
      <div
        className="absolute top-[18%] -right-24 w-[360px] h-[360px] rounded-full opacity-35 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(190,224,255,0.2) 70%, transparent 100%)",
        }}
      />
    </div>
  );
}
