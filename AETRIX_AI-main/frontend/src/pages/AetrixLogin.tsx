import React, { useState } from "react";
import { ArrowLeft, Lock, Eye, EyeOff, Mail, Database, ExternalLink, RefreshCw } from "lucide-react";
import { motion } from "motion/react";
import AetrixDotOrb from "../components/AetrixDotOrb";
import { getSupabase, isSupabaseConfigured } from "../config/supabase";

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

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResendStatus("");
    setShowResend(false);

    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured. Please define VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables.");
      return;
    }

    if (!email.trim()) {
      setError("Please enter your Email Address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setIsLoading(true);
    try {
      const supabase = getSupabase();
      console.log("Attempting Supabase login for:", email.trim());
      
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        console.error("Supabase sign-in error:", authError);

        setError(authError.message || "Invalid login credentials.");
        
        const isEmailNotConfirmed = authError.message?.toLowerCase().includes("email not confirmed") || 
                                    authError.message?.toLowerCase().includes("confirm");
        if (isEmailNotConfirmed) {
          setShowResend(true);
        } else {
          setShowResend(false);
        }
        setIsLoading(false);
        return;
      }

      const session = data.session;
      const user = data.user || session?.user;

      if (session && user) {
        console.log("Supabase login successful for user:", user.email);
        const name = user.user_metadata?.full_name || user.email?.split("@")[0] || "AETRIX User";
        
        // Pass session information back to parent handler which saves state, localStorage, and redirects to /chat
        onLoginSuccess(
          user.email || "",
          session.access_token,
          name,
          user.phone || "",
          user.user_metadata?.avatar_url || ""
        );
      } else {
        console.error("Supabase login succeeded but session or user is missing:", data);
        setError("Authentication was successful, but no active session was returned. If email confirmation is enabled, please verify your email address.");
      }
      setIsLoading(false);
    } catch (err: any) {
      console.error("Unexpected error during Supabase login:", err);
      setIsLoading(false);
      setError(err.message || "An unexpected error occurred. Unable to contact the authentication server.");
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
        setResendStatus(`Failed to resend: ${resendError.message}`);
      } else {
        setResendStatus("Confirmation email resent successfully! Please check your inbox and spam folders.");
      }
    } catch (err: any) {
      setResendStatus(`Error: ${err.message || "Unable to resend confirmation email."}`);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="absolute inset-0 w-full h-full dot-sky-bg text-[#0F172A] font-sans flex flex-col overflow-y-auto select-none z-40" id="aetrix-login-screen">
      {/* Header Bar */}
      <header className="h-[64px] shrink-0 flex items-center justify-between px-5 relative z-50">
        <button 
          onClick={onBack}
          className="p-2 text-white/90 hover:text-white hover:bg-white/15 rounded-full transition-colors cursor-pointer flex items-center gap-1"
          id="login-back-btn"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-bold tracking-[0.22em] text-sm text-white absolute left-1/2 transform -translate-x-1/2">
          AETRIX <span className="text-white/80">AI</span>
        </span>
        <div className="w-9" />
      </header>

      {/* Main Content Card container */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 py-6 relative z-10 max-w-md mx-auto w-full">
        <div className="-mb-4 relative z-20">
          <AetrixDotOrb size="md" />
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full dot-glass-card rounded-[32px] p-7 sm:p-8 pt-9 flex flex-col items-center"
          id="login-card-box"
        >
          <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] text-center font-display">
            Welcome Back
          </h2>
          <p className="text-[#64748B] text-xs mt-1 mb-6 text-center font-medium">
            Sign in with your email address
          </p>

          {/* Form states */}
          <div className="w-full">
            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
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
                          <ul className="list-decimal pl-4 text-[10px] text-amber-900/75 mt-1 space-y-1">
                            <li>Go to your <strong>Supabase Console</strong> &rarr; <strong>Authentication</strong></li>
                            <li>Click <strong>Providers</strong> &rarr; expand <strong>Email</strong></li>
                            <li>Toggle <strong>Confirm email</strong> to <strong>Disabled</strong> and click Save</li>
                            <li>Or go to <strong>Users</strong>, click your user, and click <strong>Confirm User</strong></li>
                          </ul>
                        </div>
                      </div>
                      
                      <button
                        type="button"
                        onClick={handleResendConfirmation}
                        disabled={isResending}
                        className="text-[11px] bg-white hover:bg-amber-100 text-amber-800 border border-amber-200 font-semibold px-3 py-2 rounded-xl transition-all flex items-center gap-1 cursor-pointer w-full justify-center"
                      >
                        {isResending ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : (
                          <span>Resend Verification Email</span>
                        )}
                      </button>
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
              <div className="relative flex items-center bg-[#F3F6FA] border border-slate-900/[0.06] rounded-2xl px-4 py-3.5 focus-within:bg-white focus-within:border-[#007FFF]/50 focus-within:ring-4 focus-within:ring-[#007FFF]/10 transition-all group">
                <Mail className="w-4 h-4 text-slate-400 group-focus-within:text-[#007FFF] transition-colors shrink-0 mr-3" />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full bg-transparent border-none outline-none text-[#0F172A] text-sm placeholder-slate-400 select-text"
                  id="login-email-input"
                />
              </div>

              {/* Password */}
              <div className="relative flex items-center bg-[#F3F6FA] border border-slate-900/[0.06] rounded-2xl px-4 py-3.5 focus-within:bg-white focus-within:border-[#007FFF]/50 focus-within:ring-4 focus-within:ring-[#007FFF]/10 transition-all group">
                <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-[#007FFF] transition-colors shrink-0 mr-3" />
                <input 
                  type={showPassword ? "text" : "password"} 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full bg-transparent border-none outline-none text-[#0F172A] text-sm placeholder-slate-400 pr-8 select-text"
                  id="login-password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 text-slate-400 hover:text-[#0F172A] transition-colors cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Login button */}
              <button 
                type="submit"
                disabled={isLoading}
                className="w-full h-[50px] rounded-full bg-[#007FFF] hover:bg-[#0068D6] text-white font-semibold text-sm shadow-[0_10px_26px_rgba(0,127,255,0.28)] active:scale-[0.98] transition-all flex items-center justify-center cursor-pointer mt-2"
                id="login-submit-btn"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  "Login"
                )}
              </button>
            </form>
          </div>

          {/* Switch to SignUp */}
          <div className="mt-6 text-xs text-[#64748B] font-medium text-center">
            Don’t have an account?{" "}
            <button 
              type="button"
              onClick={onNavigateToSignUp}
              className="text-[#007FFF] hover:underline font-semibold cursor-pointer ml-1"
            >
              Sign Up
            </button>
          </div>

          <div className="mt-3 text-xs text-[#64748B] font-medium text-center">
            or{" "}
            <button 
              type="button"
              onClick={() => {
                onLoginSuccess("guest@aetrix.ai", "guest-token-" + Date.now(), "Guest User", "", "");
              }}
              className="text-[#0F172A] hover:text-[#007FFF] underline-offset-2 hover:underline font-semibold cursor-pointer ml-1"
            >
              Continue as Guest
            </button>
          </div>

        </motion.div>
      </div>
    </div>
  );
}
