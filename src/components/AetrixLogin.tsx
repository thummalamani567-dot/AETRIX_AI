import React, { useState } from "react";
import { ArrowLeft, Lock, Eye, EyeOff, Mail, Database, ExternalLink, RefreshCw } from "lucide-react";
import { motion } from "motion/react";
import AetrixLogo from "./AetrixLogo";
import { getSupabase, isSupabaseConfigured, isSupabaseNetworkError } from "../supabase";
import { signInWithGoogle, saveUserProfile } from "../firebase";
import { sanitizeUserError } from "../utils/safeFetchJson";

interface AetrixLoginProps {
  onBack: () => void;
  onLoginSuccess: (email: string, token: string, name: string, phone: string, avatar?: string) => void;
  onNavigateToSignUp: () => void;
}

export default function AetrixLogin({ onBack, onLoginSuccess, onNavigateToSignUp }: AetrixLoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendStatus, setResendStatus] = useState("");
  const [showResend, setShowResend] = useState(false);

  const handleGoogleSignIn = async () => {
    if (isLoading) return;
    setError("");
    setIsLoading(true);
    try {
      const result = await signInWithGoogle();
      if (!result) {
        // Browser is navigating via redirect flow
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
        avatar
      );
    } catch (err: any) {
      const code = err?.code || "";
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        setError("Google sign-in was cancelled. Tap again whenever you're ready, or continue as Guest.");
        return;
      }
      if (code === "auth/unauthorized-domain") {
        setError("This domain isn't enabled for Google sign-in yet. Please add it in your authentication settings or continue as Guest.");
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

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResendStatus("");
    setShowResend(false);

    if (!email.trim()) {
      setError("Please enter your Email Address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    if (!isSupabaseConfigured()) {
      setError("Direct email login requires an active database. Please use Google Sign-in or Continue as Guest.");
      return;
    }

    setIsLoading(true);
    try {
      const supabase = getSupabase();
      console.log("Attempting login for:", email.trim());
      
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        if (isSupabaseNetworkError(authError)) {
          console.warn("Email auth service unreachable:", authError?.name || authError?.status || authError?.message);
          setError("Email sign-in service is currently unavailable. Please use Continue with Google or Continue as Guest.");
          setShowResend(false);
          setIsLoading(false);
          return;
        }

        console.warn("Sign-in declined:", authError?.message || authError);
        const msg = authError.message || "Invalid login credentials.";
        setError(msg);

        const isEmailNotConfirmed =
          msg.toLowerCase().includes("email not confirmed") ||
          msg.toLowerCase().includes("confirm");
        setShowResend(isEmailNotConfirmed);
        setIsLoading(false);
        return;
      }

      const session = data.session;
      const user = data.user || session?.user;

      if (session && user) {
        const name = user.user_metadata?.full_name || user.email?.split("@")[0] || "AETRIX User";
        localStorage.setItem("aetrix_auth_provider", "supabase");

        onLoginSuccess(
          user.email || "",
          session.access_token,
          name,
          user.phone || "",
          user.user_metadata?.avatar_url || ""
        );
      } else {
        setError("Authentication succeeded, but no active session was returned. If email confirmation is enabled, please check your inbox.");
      }
      setIsLoading(false);
    } catch (err: any) {
      console.warn("Email login request failed:", err?.message || err);
      setIsLoading(false);
      setError("Email sign-in service is currently unavailable. Please use Continue with Google or Continue as Guest.");
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim()) return;
    setIsResending(true);
    setResendStatus("");
    try {
      const supabase = getSupabase();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: window.location.origin + "/chat"
        }
      });
      if (resendError) {
        if (isSupabaseNetworkError(resendError)) {
          setResendStatus("Email service is currently unavailable. Please use Continue with Google or Continue as Guest.");
        } else {
          setResendStatus(`Failed to resend: ${resendError.message}`);
        }
      } else {
        setResendStatus("Confirmation email resent successfully! Please check your inbox and spam folders.");
      }
    } catch (err: any) {
      setResendStatus("Email service is currently unavailable. Please try again later or use Continue with Google.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="absolute inset-0 w-full h-full bg-white dark:bg-[#10131B] text-[#181C23] dark:text-[#E0E2ED] font-sans flex flex-col overflow-y-auto select-none z-40 transition-colors duration-200" id="aetrix-login-screen">
      {/* Soft Sky-Blue Atmospheric Bloom */}
      <div className="absolute inset-x-0 top-0 h-[55%] pointer-events-none aetrix-sky-soft opacity-95 z-0" />

      {/* Header Bar */}
      <header className="h-[60px] shrink-0 border-b border-[#E0E2ED]/80 dark:border-[#31353D]/80 bg-white/85 dark:bg-[#10131B]/85 backdrop-blur-md flex items-center justify-between px-5 relative z-50">
        <button 
          onClick={onBack}
          className="p-2 text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white hover:bg-[#F4F5F7] dark:hover:bg-[#1C2027] rounded-full transition-colors cursor-pointer flex items-center gap-1"
          id="login-back-btn"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-bold tracking-tight text-sm text-[#181C23] dark:text-[#E0E2ED] absolute left-1/2 transform -translate-x-1/2 font-display">
          Aetrix <span className="text-[#0A84FF]">AI</span>
        </span>
        <div className="w-8" />
      </header>

      {/* Main Content Card container */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-10 relative z-10 max-w-md mx-auto w-full">
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full bg-white/95 dark:bg-[#181C23]/95 backdrop-blur-md border border-[#E0E2ED] dark:border-[#31353D] rounded-[32px] p-8 shadow-[0_20px_50px_rgba(15,23,42,0.08)] flex flex-col items-center"
          id="login-card-box"
        >
          {/* Logo container */}
          <div className="mb-3 transform scale-90">
            <AetrixLogo />
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-[#181C23] dark:text-[#E0E2ED] mt-1 text-center font-display">
            Welcome Back
          </h2>
          <p className="text-[#5B5E67] dark:text-[#C0C6D6] text-xs mt-1 mb-6 text-center font-sans font-medium">
            Sign in with your email address
          </p>

          {/* Form states */}
          <div className="w-full">
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {error && (
                <div className="space-y-3">
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 text-left">
                    {error}
                  </div>
                  {showResend && (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex flex-col gap-3 text-left">
                      <div className="flex gap-2">
                        <Database className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-[11px] font-bold text-amber-800">How to fix in your Supabase project:</h4>
                          <ul className="list-decimal pl-4 text-[10px] text-amber-700 mt-1 space-y-1">
                            <li>Go to your <strong>Supabase Console</strong> &rarr; <strong>Authentication</strong></li>
                            <li>Click <strong>Providers</strong> &rarr; expand <strong>Email</strong></li>
                            <li>Toggle <strong>Confirm email</strong> to <strong>Disabled</strong> and click Save</li>
                            <li>Or go to <strong>Users</strong>, click your user, and click <strong>Confirm User</strong></li>
                          </ul>
                        </div>
                      </div>
                      
                      <div className="h-px bg-amber-200/70 my-0.5" />

                      <p className="text-[10px] text-slate-600">
                        Need another verification link? We can resend it to <strong>{email}</strong>
                      </p>
                      
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleResendConfirmation}
                          disabled={isResending}
                          className="text-[11px] bg-[#E6F1FF] hover:bg-[#CFE5FF] text-[#0D66D0] border border-[#CFE5FF] font-semibold px-2.5 py-2 rounded-xl active:scale-95 transition-all flex items-center gap-1 cursor-pointer w-full justify-center"
                        >
                          {isResending ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <span>Resend Verification Email</span>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                  {resendStatus && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-[11px] text-emerald-700 text-left">
                      {resendStatus}
                    </div>
                  )}
                </div>
              )}

              {/* Email Address */}
              <div className="flex flex-col gap-1.5">
                <div className="relative flex items-center bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl px-4 py-3.5 focus-within:border-[#0A84FF] focus-within:bg-white dark:focus-within:bg-[#262A32] transition-all duration-200 group">
                  <Mail className="w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] group-focus-within:text-[#0A84FF] transition-colors shrink-0 mr-3" />
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full bg-transparent border-none outline-none text-[#181C23] dark:text-[#E0E2ED] text-sm placeholder-[#5B5E67] dark:placeholder-[#8B91A0] select-text"
                    id="login-email-input"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1.5 relative">
                <div className="relative flex items-center bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl px-4 py-3.5 focus-within:border-[#0A84FF] focus-within:bg-white dark:focus-within:bg-[#262A32] transition-all duration-200 group">
                  <Lock className="w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] group-focus-within:text-[#0A84FF] transition-colors shrink-0 mr-3" />
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full bg-transparent border-none outline-none text-[#181C23] dark:text-[#E0E2ED] text-sm placeholder-[#5B5E67] dark:placeholder-[#8B91A0] pr-8 select-text"
                    id="login-password-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 text-[#5B5E67] dark:text-[#8B91A0] hover:text-[#181C23] dark:hover:text-white transition-colors cursor-pointer"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Login button */}
              <button 
                type="submit"
                disabled={isLoading}
                className="w-full h-[48px] rounded-full bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 text-white font-semibold text-sm shadow-[0_6px_18px_rgba(20,21,25,0.18)] active:scale-[0.98] transition-all flex items-center justify-center cursor-pointer"
                id="login-submit-btn"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  "Login"
                )}
              </button>
            </form>

            {/* Google Authentication */}
            <div className="relative my-5 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E0E2ED] dark:border-[#31353D]" />
              </div>
              <div className="relative px-3 bg-white dark:bg-[#181C23] text-[10px] text-[#5B5E67] dark:text-[#8B91A0] uppercase tracking-widest font-semibold">
                or continue with
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full h-[46px] rounded-full bg-white dark:bg-[#1C2027] hover:bg-[#F4F5F7] dark:hover:bg-[#262A32] border border-[#E0E2ED] dark:border-[#31353D] text-[#181C23] dark:text-[#E0E2ED] font-medium text-xs active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-xs"
              id="login-google-btn"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
              <span>Continue with Google</span>
            </button>
          </div>

          {/* Switch to SignUp */}
          <div className="mt-7 text-xs text-[#5B5E67] dark:text-[#C0C6D6] font-medium text-center">
            Don’t have an account?{" "}
            <button 
              type="button"
              onClick={onNavigateToSignUp}
              className="text-[#0A84FF] hover:underline font-semibold cursor-pointer ml-1"
            >
              Sign Up
            </button>
          </div>

          <div className="mt-3 text-xs text-[#5B5E67] dark:text-[#8B91A0] font-medium text-center">
            or{" "}
            <button 
              type="button"
              onClick={() => {
                onLoginSuccess("guest@aetrix.ai", "guest-token-" + Date.now(), "Guest User", "", "");
              }}
              className="text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer ml-1"
            >
              Continue as Guest
            </button>
          </div>

        </motion.div>
      </div>
    </div>
  );
}
