import React, { useState } from "react";
import { ArrowLeft, UserRound } from "lucide-react";
import { motion } from "motion/react";
import AetrixLogo from "./AetrixLogo";
import { auth as fbAuth, logOutFirebase, signInWithGoogle, saveUserProfile } from "../firebase";
import { sanitizeUserError } from "../utils/safeFetchJson";

interface AetrixLoginProps {
  onBack: () => void;
  onLoginSuccess: (
    email: string,
    token: string,
    name: string,
    phone: string,
    avatar?: string,
    provider?: "firebase" | "guest"
  ) => void;
  onNavigateToSignUp?: () => void;
}

export default function AetrixLogin({ onBack, onLoginSuccess }: AetrixLoginProps) {
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    if (isLoading) return;
    setError("");
    setIsLoading(true);
    try {
      const result = await signInWithGoogle();
      if (!result) {
        // Browser is navigating via Firebase redirect flow
        return;
      }

      const user = result.user;
      const name = user.displayName || user.email?.split("@")[0] || "AETRIX User";
      const avatar = user.photoURL || "";
      const token = await user.getIdToken();

      localStorage.setItem("aetrix_auth_provider", "firebase");

      saveUserProfile({
        id: user.uid,
        fullName: name,
        email: user.email || "",
        avatarUrl: avatar,
        updatedAt: new Date().toISOString(),
      }).catch((saveErr) => {
        console.warn("Could not sync profile to Firestore:", saveErr);
      });

      onLoginSuccess(
        user.email || "",
        token,
        name,
        user.phoneNumber || "",
        avatar,
        "firebase"
      );
    } catch (err: any) {
      const code = err?.code || "";
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        setError("Google sign-in was cancelled. Tap Continue with Google or continue as Guest.");
        return;
      }
      if (code === "auth/unauthorized-domain") {
        setError("This domain isn't authorized for Google sign-in yet. Please add it in Firebase Authentication settings or continue as Guest.");
        return;
      }
      if (code === "auth/operation-not-allowed") {
        setError("Google sign-in is not enabled yet in Firebase Authentication. Please enable it or continue as Guest.");
        return;
      }
      if (code === "auth/network-request-failed") {
        setError("Unable to reach Google sign-in right now. Please check your connection and try again.");
        return;
      }
      console.error("Google sign-in error:", err);
      setError(sanitizeUserError(err?.message, "Google sign-in failed. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestContinue = async () => {
    if (isLoading) return;
    setError("");
    setIsLoading(true);
    try {
      if (fbAuth.currentUser) {
        await logOutFirebase().catch(() => {});
      }
      localStorage.setItem("aetrix_auth_provider", "guest");
      onLoginSuccess(
        "guest@aetrix.ai",
        `guest-token-${Date.now()}`,
        "Guest User",
        "",
        "",
        "guest"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="absolute inset-0 w-full h-full bg-[#10131B] text-[#E0E2ED] font-sans flex flex-col overflow-y-auto select-none z-40"
      id="aetrix-login-screen"
    >
      {/* Soft Sky-Blue Atmospheric Bloom */}
      <div className="absolute inset-x-0 top-0 h-[55%] pointer-events-none aetrix-sky-soft opacity-95 z-0" />

      {/* Header Bar */}
      <header className="h-[60px] shrink-0 border-b border-[#31353D]/80 bg-[#10131B]/85 backdrop-blur-md flex items-center justify-between px-5 relative z-50">
        <button
          onClick={onBack}
          className="p-2 text-[#C0C6D6] hover:text-white hover:bg-[#1C2027] rounded-full transition-colors cursor-pointer flex items-center gap-1"
          id="login-back-btn"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-bold tracking-tight text-sm text-[#E0E2ED] absolute left-1/2 transform -translate-x-1/2 font-display">
          Aetrix <span className="text-[#0A84FF]">AI</span>
        </span>
        <div className="w-8" />
      </header>

      {/* Main Content Card */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-10 relative z-10 max-w-md mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full bg-[#181C23]/95 backdrop-blur-md border border-[#31353D] rounded-[32px] p-8 shadow-[0_20px_50px_rgba(0,0,0,0.45)] flex flex-col items-center"
          id="login-card-box"
        >
          <div className="mb-3 transform scale-95">
            <AetrixLogo />
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-white mt-1 text-center font-display">
            Welcome to Aetrix AI
          </h2>
          <p className="text-[#C0C6D6] text-xs mt-1.5 mb-7 text-center font-sans font-medium">
            Sign in with Google or continue as Guest
          </p>

          {error && (
            <div className="w-full mb-5 p-3.5 bg-rose-950/50 border border-rose-500/40 rounded-2xl text-xs text-rose-200 text-left leading-relaxed">
              {error}
            </div>
          )}

          {/* Exactly two options: Google & Guest */}
          <div className="w-full flex flex-col gap-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full h-[50px] rounded-full bg-[#0A84FF] hover:bg-[#3E90FF] text-white font-semibold text-sm active:scale-[0.98] transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
              id="login-google-btn"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                      <path
                        fill="#2563EB"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.04h3.88c2.27-2.09 3.66-5.17 3.66-9.14z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.04c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.13C3.26 21.36 7.33 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.28c-.25-.72-.38-1.49-.38-2.28s.13-1.56.38-2.28V6.59H1.25C.45 8.18 0 9.97 0 12s.45 3.82 1.25 5.41l4.03-3.13z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.59l4.03 3.13c.95-2.83 3.6-4.97 6.72-4.97z"
                      />
                    </svg>
                  </span>
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleGuestContinue}
              disabled={isLoading}
              className="w-full h-[50px] rounded-full bg-[#1C2027] hover:bg-[#262A32] border border-[#31353D] text-[#E0E2ED] font-medium text-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
              id="login-guest-btn"
            >
              <UserRound className="w-4 h-4 text-[#C0C6D6]" />
              <span>Continue as Guest</span>
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
