import React, { useState } from "react";
import { ArrowLeft, User, Lock, Eye, EyeOff, Mail } from "lucide-react";
import { motion } from "motion/react";
import AetrixDotOrb from "../components/AetrixDotOrb";
import { getSupabase, isSupabaseConfigured } from "../config/supabase";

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
  const [showTermsModal, setShowTermsModal] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured. Please define VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables.");
      return;
    }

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
        setError(authError.message);
        setIsLoading(false);
        return;
      }

      if (data.user) {
        const session = data.session;
        if (!session) {
          // Email confirmation is required by Supabase configuration
          setIsConfirmationRequired(true);
          setIsLoading(false);
          return;
        }

        const name = data.user.user_metadata?.full_name || fullName.trim();
        const token = session.access_token;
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
      setError(err.message || "Network or server connection failed. Please try again.");
    }
  };

  return (
    <div className="absolute inset-0 w-full h-full dot-sky-bg text-[#0F172A] font-sans flex flex-col overflow-y-auto select-none z-40" id="aetrix-signup-screen">
      {/* Header Bar */}
      <header className="h-[64px] shrink-0 flex items-center justify-between px-5 relative z-50">
        <button 
          onClick={onBack}
          className="p-2 text-white/90 hover:text-white hover:bg-white/15 rounded-full transition-colors cursor-pointer flex items-center gap-1"
          id="signup-back-btn"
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
          id="signup-card-box"
        >
          {isConfirmationRequired ? (
            <div className="w-full text-center flex flex-col items-center py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-5">
                <Mail className="w-8 h-8 text-emerald-500" />
              </div>
              
              <h3 className="text-xl font-bold text-[#0F172A] mb-2">Verify your email</h3>
              <p className="text-xs text-[#64748B] mb-6 max-w-sm leading-relaxed">
                We've sent a verification link to <strong className="text-[#0F172A]">{email}</strong>. 
                Please check your inbox and click the link to confirm your account, then log in below.
              </p>

              <button
                type="button"
                onClick={onNavigateToLogin}
                className="w-full h-[50px] rounded-full bg-[#007FFF] hover:bg-[#0068D6] text-white font-semibold text-sm shadow-[0_10px_26px_rgba(0,127,255,0.28)] active:scale-[0.98] transition-all flex items-center justify-center cursor-pointer mb-3"
              >
                Go to Login
              </button>

              <button 
                type="button"
                onClick={() => {
                  onSignUpSuccess("guest@aetrix.ai", "guest-token-" + Date.now(), "Guest User", "", "");
                }}
                className="text-xs text-[#007FFF] hover:underline font-semibold cursor-pointer mb-3"
              >
                Continue as Guest
              </button>

              <button
                type="button"
                onClick={() => setIsConfirmationRequired(false)}
                className="text-xs text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer"
              >
                Back to sign up
              </button>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] text-center font-display">
                Create Account
              </h2>
              <p className="text-[#64748B] text-xs mt-1 mb-6 text-center font-medium">
                Join AETRIX AI with your email address
              </p>

              <form onSubmit={handleSubmit} className="w-full space-y-3.5">
                {error && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 text-left">
                    {error}
                  </div>
                )}

                {/* Full Name */}
                <div className="relative flex items-center bg-[#F3F6FA] border border-slate-900/[0.06] rounded-2xl px-4 py-3.5 focus-within:bg-white focus-within:border-[#007FFF]/50 focus-within:ring-4 focus-within:ring-[#007FFF]/10 transition-all group">
                  <User className="w-4 h-4 text-slate-400 group-focus-within:text-[#007FFF] transition-colors shrink-0 mr-3" />
                  <input 
                    type="text" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full bg-transparent border-none outline-none text-[#0F172A] text-sm placeholder-slate-400 select-text"
                    id="signup-fullname-input"
                  />
                </div>

                {/* Email Address */}
                <div className="relative flex items-center bg-[#F3F6FA] border border-slate-900/[0.06] rounded-2xl px-4 py-3.5 focus-within:bg-white focus-within:border-[#007FFF]/50 focus-within:ring-4 focus-within:ring-[#007FFF]/10 transition-all group">
                  <Mail className="w-4 h-4 text-slate-400 group-focus-within:text-[#007FFF] transition-colors shrink-0 mr-3" />
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full bg-transparent border-none outline-none text-[#0F172A] text-sm placeholder-slate-400 select-text"
                    id="signup-email-input"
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
                    id="signup-password-input"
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

                {/* Confirm Password */}
                <div className="relative flex items-center bg-[#F3F6FA] border border-slate-900/[0.06] rounded-2xl px-4 py-3.5 focus-within:bg-white focus-within:border-[#007FFF]/50 focus-within:ring-4 focus-within:ring-[#007FFF]/10 transition-all group">
                  <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-[#007FFF] transition-colors shrink-0 mr-3" />
                  <input 
                    type={showConfirmPassword ? "text" : "password"} 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm Password"
                    className="w-full bg-transparent border-none outline-none text-[#0F172A] text-sm placeholder-slate-400 pr-8 select-text"
                    id="signup-confirmpassword-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 text-slate-400 hover:text-[#0F172A] transition-colors cursor-pointer"
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Agree Terms Checkbox */}
                <div className="flex items-start gap-2.5 pt-1 select-none text-left">
                  <input 
                    type="checkbox"
                    id="signup-agree-checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 accent-[#007FFF]"
                  />
                  <label htmlFor="signup-agree-checkbox" className="text-xs text-[#64748B] leading-normal font-medium">
                    I agree to the{" "}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setShowTermsModal(true);
                      }}
                      className="text-[#007FFF] hover:underline cursor-pointer font-semibold"
                    >
                      Terms & Privacy Policy
                    </button>
                  </label>
                </div>

                {/* Sign Up button */}
                <button 
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-[50px] rounded-full bg-[#007FFF] hover:bg-[#0068D6] text-white font-semibold text-sm shadow-[0_10px_26px_rgba(0,127,255,0.28)] active:scale-[0.98] transition-all flex items-center justify-center cursor-pointer"
                  id="signup-submit-btn"
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  ) : (
                    "Sign Up"
                  )}
                </button>
              </form>

              {/* Switch to Login */}
              <div className="mt-6 text-xs text-[#64748B] font-medium text-center">
                Already have an account?{" "}
                <button 
                  type="button"
                  onClick={onNavigateToLogin}
                  className="text-[#007FFF] hover:underline font-semibold cursor-pointer ml-1"
                >
                  Login
                </button>
              </div>

              <div className="mt-3 text-xs text-[#64748B] font-medium text-center">
                or{" "}
                <button 
                  type="button"
                  onClick={() => {
                    onSignUpSuccess("guest@aetrix.ai", "guest-token-" + Date.now(), "Guest User", "", "");
                  }}
                  className="text-[#0F172A] hover:text-[#007FFF] hover:underline font-semibold cursor-pointer ml-1"
                >
                  Continue as Guest
                </button>
              </div>
            </>
          )}

        </motion.div>
      </div>

      {showTermsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowTermsModal(false)}>
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-[#0F172A]">Terms & Privacy Policy</h3>
            <div className="space-y-2.5 text-xs text-[#475569] leading-relaxed max-h-72 overflow-y-auto pr-1">
              <p><strong className="text-[#0F172A]">1. Acceptable Use:</strong> AETRIX AI is designed for productive, lawful assistance. Misuse or malicious automation is prohibited.</p>
              <p><strong className="text-[#0F172A]">2. Privacy & Data:</strong> Your conversations, projects, and library items are stored locally in your browser unless explicitly synced via Supabase authentication.</p>
              <p><strong className="text-[#0F172A]">3. Security:</strong> AI API keys and server credentials remain exclusively on the backend server.</p>
              <p><strong className="text-[#0F172A]">4. AI Outputs:</strong> Generated content may occasionally be inaccurate; verify critical information independently.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAgreeTerms(true);
                setShowTermsModal(false);
              }}
              className="w-full py-3 rounded-full bg-[#007FFF] hover:bg-[#0068D6] text-white text-xs font-semibold cursor-pointer"
            >
              Accept & Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
