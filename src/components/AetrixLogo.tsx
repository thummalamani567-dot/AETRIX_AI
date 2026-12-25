import React from "react";
import { AetrixCloudAvatar, CloudTint } from "./AetrixCloudAvatar";

export default function AetrixLogo({
  size = 86,
  showTagline = true,
  inverted = false,
  tint = "blue",
}: {
  size?: number;
  showTagline?: boolean;
  inverted?: boolean;
  tint?: CloudTint;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center select-none"
      id="aetrix-logo-container"
    >
      <AetrixCloudAvatar size={size} mood="idle" tint={tint} floating={true} />

      <h1
        className={`text-2xl font-normal tracking-tight mt-2 text-center font-display ${
          inverted ? "text-white" : "text-[#181C23] dark:text-[#E0E2ED]"
        }`}
        id="aetrix-logo-heading"
      >
        Aetrix <span className="text-[#0A84FF]">AI</span>
      </h1>

      {showTagline && (
        <p
          className={`text-xs font-medium mt-1 text-center font-sans ${
            inverted ? "text-white/80" : "text-[#5B5E67] dark:text-[#C0C6D6]"
          }`}
          id="aetrix-logo-tagline"
        >
          Your proactive AI assistant
        </p>
      )}
    </div>
  );
}
