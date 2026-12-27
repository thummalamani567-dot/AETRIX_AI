import React, { useState } from "react";
import { ArrowLeft, User, Lock, Eye, EyeOff, Mail } from "lucide-react";
import { motion } from "motion/react";
import AetrixLogo from "./AetrixLogo";
import { getSupabase, isSupabaseConfigured, isSupabaseNetworkError } from "../supabase";
import { signInWithGoogle, saveUserProfile } from "../firebase";
import { sanitizeUserError } from "../utils/safeFetchJson";

interface AetrixSignUpProps {
  onBack: () => void;
  onSignUpSuccess: (email: string, token: string, name: string, phone: string, avatar?: string) => void;
  onNavigateToLogin: () => void;
}

export default function AetrixSignUp({ onBack, onSignUpSuccess, onNavigateToLogin }: AetrixSignUpProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isConfirmationRequired, setIsConfirmationRequired] = useState(false);

  const handleGoogleSignUp = async () => {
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
      const name = user.displayName || user.email?.split("@")[0] || fullName.trim() || "AETRIX User";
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

      onSignUpSuccess(
        user.email || "",
        token,
        name,
        user.phoneNumber || "",
        avatar
      );
    } catch (err: any) {
      const code = err?.code || "";
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        setError("Google sign-up was cancelled. Tap again whenever you're ready, or continue as Guest.");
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
      console.error("Google sign-up error:", err);
      setError(sanitizeUserError(err?.message, "Google registration failed. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!fullName.trim()) {
      setError("Please enter your Full Name.");
      return;
    }
    if (!email.trim()) {
      setError("Please enter your Email Address.");
      return;
    }
    if (!password) {
      setError("Please create a password.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!agreeTerms) {
      setError("You must agree to the Terms & Privacy Policy to register.");
      return;
    }

    if (!isSupabaseConfigured()) {
      setError("Direct email registration requires an active database. Please sign up with Google or Continue as Guest.");
      return;
    }

    setIsLoading(true);
    try {
      const supabase = getSupabase();
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            avatar_url: "",
          }
        }
      });

      if (authError) {
        if (isSupabaseNetworkError(authError)) {
          console.warn("Email registration service unreachable:", authError?.name || authError?.status || authError?.message);
          setError("Email sign-up service is currently unavailable. Please use Sign up with Google or Continue as Guest.");
        } else {
          setError(authError.message || "Registration failed.");
        }
        setIsLoading(false);
        return;
      }

      if (data.user) {
        const session = data.session;
        if (!session) {
          setIsConfirmationRequired(true);
          setIsLoading(false);
          return;
        }

        const name = data.user.user_metadata?.full_name || fullName.trim();
        const token = session.access_token;
        localStorage.setItem("aetrix_auth_provider", "supabase");
        onSignUpSuccess(
          data.user.email || email.trim(),
          token,
          name,
          data.user.phone || "",
          data.user.user_metadata?.avatar_url || ""
        );
      } else {
        setError("Registration succeeded, but no user data was returned.");
      }
      setIsLoading(false);
    } catch (err: any) {
      setIsLoading(false);
      setError("Unable to reach authentication server. Please sign up with Google or continue as Guest.");
    }
  };

  return (
    <div className="absolute inset-0 w-full h-full bg-white dark:bg-[#10131B] text-[#181C23] dark:text-[#E0E2ED] font-sans flex flex-col overflow-y-auto select-none z-40 transition-colors duration-200" id="aetrix-signup-screen">
      {/* Soft Sky-Blue Atmospheric Bloom */}
      <div className="absolute inset-x-0 top-0 h-[55%] pointer-events-none aetrix-sky-soft opacity-95 z-0" />

      {/* Header Bar */}
      <header className="h-[60px] shrink-0 border-b border-[#E0E2ED]/80 dark:border-[#31353D]/80 bg-white/85 dark:bg-[#10131B]/85 backdrop-blur-md flex items-center justify-between px-5 relative z-50">
        <button 
          onClick={onBack}
          className="p-2 text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white hover:bg-[#F4F5F7] dark:hover:bg-[#1C2027] rounded-full transition-colors cursor-pointer flex items-center gap-1"
          id="signup-back-btn"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-bold tracking-tight text-sm text-[#181C23] dark:text-[#E0E2ED] absolute left-1/2 transform -translate-x-1/2 font-display">
          Aetrix <span className="text-[#0A84FF]">AI</span>
        </span>
        <div className="w-8" />
      </header>

      {/* Main Content Card container */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 relative z-10 max-w-md mx-auto w-full">
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full bg-white/95 dark:bg-[#181C23]/95 backdrop-blur-md border border-[#E0E2ED] dark:border-[#31353D] rounded-[32px] p-8 shadow-[0_20px_50px_rgba(15,23,42,0.08)] flex flex-col items-center"
          id="signup-card-box"
        >
          {/* Logo container */}
          <div className="mb-3 transform scale-90">
            <AetrixLogo />
          </div>

          {isConfirmationRequired ? (
            <div className="w-full text-center flex flex-col items-center py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center mb-6">
                <Mail className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              
              <h3 className="text-xl font-bold text-[#181C23] dark:text-[#E0E2ED] mb-2 font-display">Verify your email</h3>
              <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6] mb-6 max-w-sm leading-relaxed">
                We've sent a verification link to <strong className="text-[#181C23] dark:text-white">{email}</strong>. 
                Please check your inbox and click the link to confirm your account, then you can log in below.
              </p>

              <div className="flex flex-col gap-2.5 w-full mb-4">
                <button
                  type="button"
                  onClick={onNavigateToLogin}
                  className="w-full h-[48px] rounded-full bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 text-white font-semibold text-sm shadow-[0_6px_18px_rgba(20,21,25,0.18)] active:scale-[0.98] transition-all flex items-center justify-center cursor-pointer"
                >
                  Go to Login
                </button>
              </div>

              <div className="mt-2 text-xs text-[#5B5E67] dark:text-[#C0C6D6] font-medium text-center mb-4">
                or{" "}
                <button 
                  type="button"
                  onClick={() => {
                    onSignUpSuccess("guest@aetrix.ai", "guest-token-" + Date.now(), "Guest User", "", "");
                  }}
                  className="text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer ml-1"
                >
                  Continue as Guest
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsConfirmationRequired(false)}
                className="text-xs text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white transition-colors cursor-pointer"
              >
                Back to sign up
              </button>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold tracking-tight text-[#181C23] dark:text-[#E0E2ED] mt-1 text-center font-display">
                Create Account
              </h2>
              <p className="text-[#5B5E67] dark:text-[#C0C6D6] text-xs mt-1 mb-6 text-center font-sans font-medium">
                Join Aetrix AI with your email address
              </p>

              <form onSubmit={handleSubmit} className="w-full space-y-4">
                {error && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 text-left">
                    {error}
                  </div>
                )}

                {/* Full Name */}
                <div className="flex flex-col gap-1.5">
                  <div className="relative flex items-center bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl px-4 py-3.5 focus-within:border-[#0A84FF] focus-within:bg-white dark:focus-within:bg-[#262A32] transition-all duration-200 group">
                    <User className="w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] group-focus-within:text-[#0A84FF] transition-colors shrink-0 mr-3" />
                    <input 
                      type="text" 
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full bg-transparent border-none outline-none text-[#181C23] dark:text-[#E0E2ED] text-sm placeholder-[#5B5E67] dark:placeholder-[#8B91A0] select-text"
                      id="signup-fullname-input"
                    />
                  </div>
                </div>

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
                      id="signup-email-input"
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
                      id="signup-password-input"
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

                {/* Confirm Password */}
                <div className="flex flex-col gap-1.5 relative">
                  <div className="relative flex items-center bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl px-4 py-3.5 focus-within:border-[#0A84FF] focus-within:bg-white dark:focus-within:bg-[#262A32] transition-all duration-200 group">
                    <Lock className="w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] group-focus-within:text-[#0A84FF] transition-colors shrink-0 mr-3" />
                    <input 
                      type={showConfirmPassword ? "text" : "password"} 
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm Password"
                      className="w-full bg-transparent border-none outline-none text-[#181C23] dark:text-[#E0E2ED] text-sm placeholder-[#5B5E67] dark:placeholder-[#8B91A0] pr-8 select-text"
                      id="signup-confirmpassword-input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-4 text-[#5B5E67] dark:text-[#8B91A0] hover:text-[#181C23] dark:hover:text-white transition-colors cursor-pointer"
                      tabIndex={-1}
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Agree Terms Checkbox */}
                <div className="flex items-start gap-2.5 pt-1.5 select-none text-left">
                  <input 
                    type="checkbox"
                    id="signup-agree-checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-[#E0E2ED] dark:border-[#31353D] text-[#0A84FF] focus:ring-0 focus:ring-offset-0"
                  />
                  <label htmlFor="signup-agree-checkbox" className="text-xs text-[#5B5E67] dark:text-[#C0C6D6] leading-normal font-sans font-medium">
                    I agree to the <span className="text-[#0A84FF] hover:underline cursor-pointer">Terms & Privacy Policy</span>
                  </label>
                </div>

                {/* Sign Up button */}
                <button 
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-[48px] rounded-full bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 text-white font-semibold text-sm shadow-[0_6px_18px_rgba(20,21,25,0.18)] active:scale-[0.98] transition-all flex items-center justify-center cursor-pointer"
                  id="signup-submit-btn"
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    "Sign Up"
                  )}
                </button>
              </form>

              {/* Google Authentication */}
              <div className="relative my-5 flex items-center justify-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#E0E2ED] dark:border-[#31353D]" />
                </div>
                <div className="relative px-3 bg-white dark:bg-[#181C23] text-[10px] text-[#5B5E67] dark:text-[#8B91A0] uppercase tracking-widest font-semibold">
                  or register with
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignUp}
                disabled={isLoading}
                className="w-full h-[46px] rounded-full bg-white dark:bg-[#1C2027] hover:bg-[#F4F5F7] dark:hover:bg-[#262A32] border border-[#E0E2ED] dark:border-[#31353D] text-[#181C23] dark:text-[#E0E2ED] font-medium text-xs active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-xs"
                id="signup-google-btn"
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
                <span>Sign up with Google</span>
              </button>

              {/* Switch to Login */}
              <div className="mt-7 text-xs text-[#5B5E67] dark:text-[#C0C6D6] font-medium text-center">
                Already have an account?{" "}
                <button 
                  type="button"
                  onClick={onNavigateToLogin}
                  className="text-[#0A84FF] hover:underline font-semibold cursor-pointer ml-1"
                >
                  Login
                </button>
              </div>

              <div className="mt-3 text-xs text-[#5B5E67] dark:text-[#8B91A0] font-medium text-center">
                or{" "}
                <button 
                  type="button"
                  onClick={() => {
                    onSignUpSuccess("guest@aetrix.ai", "guest-token-" + Date.now(), "Guest User", "", "");
                  }}
                  className="text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer ml-1"
                >
                  Continue as Guest
                </button>
              </div>
            </>
          )}

        </motion.div>
      </div>
    </div>
  );
}
