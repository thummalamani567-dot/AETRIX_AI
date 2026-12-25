import React, { useState } from "react";
import {
  ArrowLeft,
  Bell,
  Globe,
  Shield,
  Lock,
  Cpu,
  Database,
  HelpCircle,
  Info,
  ChevronRight,
  FileText,
  LogOut,
  Palette,
  Sun,
  Moon,
  Check,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";

interface AetrixSettingsProps {
  onBack: () => void;
  addToast: (message: string, type?: "success" | "error" | "info") => void;
  userEmail?: string;
  onLogout?: () => void;
  onClearChatHistory?: () => void;
}

export default function AetrixSettings({
  onBack,
  addToast,
  userEmail,
  onLogout,
  onClearChatHistory,
}: AetrixSettingsProps) {
  const { theme, setTheme, toggleTheme } = useTheme();
  const [notifications, setNotifications] = useState({
    push: true,
    email: false,
    sound: true,
    updates: true,
  });
  const [language, setLanguage] = useState("english");
  const [privacyMode, setPrivacyMode] = useState(true);
  const [aiCreativity, setAiCreativity] = useState(70);
  const [twoFactor, setTwoFactor] = useState(false);
  const [activeGroup, setActiveGroup] = useState<string | null>("appearance");

  const handleToggleNotification = (key: keyof typeof notifications) => {
    setNotifications((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      addToast(`${String(key).toUpperCase()} notifications updated.`, "success");
      return updated;
    });
  };

  const cardClass =
    "bg-white dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-[22px] overflow-hidden shadow-[0_4px_20px_rgba(15,23,42,0.03)] transition-colors";
  const headerBtnClass =
    "w-full flex items-center justify-between p-4 hover:bg-[#F4F5F7] dark:hover:bg-[#262A32] transition-colors cursor-pointer text-left";
  const bodyClass =
    "p-4 border-t border-[#E0E2ED]/80 dark:border-[#31353D] bg-[#F4F5F7]/70 dark:bg-[#181C23] space-y-4";

  return (
    <div
      className="w-full h-[100dvh] max-h-[100dvh] bg-white dark:bg-[#10131B] text-[#181C23] dark:text-[#E0E2ED] font-sans flex flex-col overflow-y-auto select-none transition-colors duration-200"
      id="aetrix-settings-screen"
    >
      {/* Subtle Sky Bloom */}
      <div className="fixed inset-x-0 top-0 h-[38vh] pointer-events-none aetrix-sky-soft z-0" />

      {/* Top Sticky Navbar */}
      <header className="h-[64px] shrink-0 border-b border-[#E0E2ED]/80 dark:border-[#31353D]/80 flex items-center justify-between px-5 relative z-40 bg-white/90 dark:bg-[#10131B]/90 backdrop-blur-md sticky top-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="w-10 h-10 text-[#181C23] dark:text-[#E0E2ED] bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] hover:bg-[#EBEDF8] dark:hover:bg-[#262A32] rounded-full transition-all cursor-pointer flex items-center justify-center"
          id="settings-back-btn"
        >
          <ArrowLeft className="w-[18px] h-[18px]" />
        </button>
        <span className="font-bold tracking-tight text-sm text-[#181C23] dark:text-[#E0E2ED] absolute left-1/2 -translate-x-1/2 font-display">
          Aetrix <span className="text-[#0A84FF]">AI</span>
        </span>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          id="settings-theme-toggle"
          className="w-10 h-10 text-[#181C23] dark:text-[#E0E2ED] bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] hover:bg-[#EBEDF8] dark:hover:bg-[#262A32] rounded-full transition-all cursor-pointer flex items-center justify-center"
        >
          {theme === "dark" ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
        </button>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-lg mx-auto w-full px-5 py-8 relative z-20 space-y-6 pb-20">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#181C23] dark:text-[#E0E2ED] font-display">
            Settings
          </h1>
          <p className="text-[#5B5E67] dark:text-[#C0C6D6] text-xs">
            Configure your Aetrix experience
          </p>
        </div>

        <div className="space-y-3">
          {/* Group 0: Appearance & Theme */}
          <div className={cardClass}>
            <button
              type="button"
              onClick={() => setActiveGroup(activeGroup === "appearance" ? null : "appearance")}
              className={headerBtnClass}
              id="settings-appearance-toggle"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#E6F1FF] dark:bg-[#264778]/50 flex items-center justify-center">
                  <Palette className="w-4 h-4 text-[#0A84FF] dark:text-[#AAC7FF]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">
                    Appearance & Theme
                  </h3>
                  <p className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6]">
                    {theme === "dark" ? "Dark mode active" : "Light mode active"}
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] transition-transform ${
                  activeGroup === "appearance" ? "rotate-90" : ""
                }`}
              />
            </button>

            {activeGroup === "appearance" && (
              <div className={bodyClass}>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setTheme("light");
                      addToast("Switched to Light theme.", "info");
                    }}
                    id="theme-option-light"
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                      theme === "light"
                        ? "border-[#0A84FF] bg-[#E6F1FF] text-[#005AB3]"
                        : "border-[#E0E2ED] dark:border-[#31353D] bg-white dark:bg-[#1C2027] text-[#181C23] dark:text-[#E0E2ED] hover:border-[#0A84FF]/60"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Sun className="w-4 h-4" />
                      <span className="text-xs font-semibold">Light</span>
                    </div>
                    {theme === "light" && <Check className="w-4 h-4 text-[#0A84FF]" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTheme("dark");
                      addToast("Switched to Dark theme.", "info");
                    }}
                    id="theme-option-dark"
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                      theme === "dark"
                        ? "border-[#0A84FF] bg-[#264778]/50 text-[#AAC7FF]"
                        : "border-[#E0E2ED] dark:border-[#31353D] bg-white dark:bg-[#1C2027] text-[#181C23] dark:text-[#E0E2ED] hover:border-[#0A84FF]/60"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Moon className="w-4 h-4" />
                      <span className="text-xs font-semibold">Dark</span>
                    </div>
                    {theme === "dark" && <Check className="w-4 h-4 text-[#0A84FF]" />}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Group 1: Notifications */}
          <div className={cardClass}>
            <button
              type="button"
              onClick={() =>
                setActiveGroup(activeGroup === "notifications" ? null : "notifications")
              }
              className={headerBtnClass}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/50 flex items-center justify-center">
                  <Bell className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">
                    Notification Settings
                  </h3>
                  <p className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6]">
                    Push alerts, sounds, and updates
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] transition-transform ${
                  activeGroup === "notifications" ? "rotate-90" : ""
                }`}
              />
            </button>

            {activeGroup === "notifications" && (
              <div className={bodyClass}>
                {[
                  {
                    key: "push" as const,
                    label: "Push Notifications",
                    desc: "Immediate real-time alerts",
                  },
                  {
                    key: "email" as const,
                    label: "Weekly Summaries",
                    desc: "Email insights and session recaps",
                  },
                  {
                    key: "sound" as const,
                    label: "Workspace Audio",
                    desc: "Subtle feedback sounds on completion",
                  },
                  {
                    key: "updates" as const,
                    label: "Product Updates",
                    desc: "New features and release advisories",
                  },
                ].map((item) => {
                  const val = notifications[item.key];
                  return (
                    <div key={item.key} className="flex items-center justify-between py-1">
                      <div className="pr-4">
                        <span className="text-xs font-semibold text-[#181C23] dark:text-[#E0E2ED] block">
                          {item.label}
                        </span>
                        <span className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6] block">
                          {item.desc}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleNotification(item.key)}
                        className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer flex items-center ${
                          val ? "bg-[#0A84FF]" : "bg-[#E0E2ED] dark:bg-[#31353D]"
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                            val ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Group 3: Language */}
          <div className={cardClass}>
            <button
              type="button"
              onClick={() => setActiveGroup(activeGroup === "language" ? null : "language")}
              className={headerBtnClass}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center">
                  <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">
                    Language & Region
                  </h3>
                  <p className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6]">
                    Display language and formatting
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] transition-transform ${
                  activeGroup === "language" ? "rotate-90" : ""
                }`}
              />
            </button>

            {activeGroup === "language" && (
              <div className={bodyClass}>
                <label className="text-[10px] font-bold text-[#5B5E67] dark:text-[#C0C6D6] uppercase tracking-widest block">
                  Display Language
                </label>
                <div className="space-y-1.5">
                  {[
                    { id: "english", label: "English (United States)", short: "EN-US" },
                    { id: "spanish", label: "Español (España)", short: "ES-ES" },
                    { id: "french", label: "Français (France)", short: "FR-FR" },
                    { id: "japanese", label: "日本語 (日本)", short: "JA-JP" },
                  ].map((l) => {
                    const isSel = language === l.id;
                    return (
                      <button
                        type="button"
                        key={l.id}
                        onClick={() => {
                          setLanguage(l.id);
                          addToast(`Display language switched to ${l.label}.`, "info");
                        }}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          isSel
                            ? "border-[#0A84FF] bg-[#E6F1FF] dark:bg-[#264778]/50 text-[#0A84FF] dark:text-[#AAC7FF]"
                            : "border-[#E0E2ED] dark:border-[#31353D] bg-white dark:bg-[#1C2027] hover:bg-[#F4F5F7] dark:hover:bg-[#262A32] text-[#181C23] dark:text-[#E0E2ED]"
                        }`}
                      >
                        <span>{l.label}</span>
                        <span className="text-[10px] opacity-70 font-mono">{l.short}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Group 4: Privacy */}
          <div className={cardClass}>
            <button
              type="button"
              onClick={() => setActiveGroup(activeGroup === "privacy" ? null : "privacy")}
              className={headerBtnClass}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/50 flex items-center justify-center">
                  <Shield className="w-4 h-4 text-[#0A84FF] dark:text-[#3E90FF]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">
                    Privacy Controls
                  </h3>
                  <p className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6]">
                    Data controls and private threading
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] transition-transform ${
                  activeGroup === "privacy" ? "rotate-90" : ""
                }`}
              />
            </button>

            {activeGroup === "privacy" && (
              <div className={bodyClass}>
                <div className="flex items-start justify-between">
                  <div className="pr-4">
                    <span className="text-xs font-semibold text-[#181C23] dark:text-[#E0E2ED] block">
                      Private Threading Mode
                    </span>
                    <span className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6] block">
                      Avoid persisting local chat history after ending sessions.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPrivacyMode(!privacyMode);
                      addToast(
                        privacyMode ? "Private mode turned off." : "Private mode enabled.",
                        "info"
                      );
                    }}
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer flex items-center shrink-0 ${
                      privacyMode ? "bg-[#0A84FF]" : "bg-[#E0E2ED] dark:bg-[#31353D]"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                        privacyMode ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Group 5: Security */}
          <div className={cardClass}>
            <button
              type="button"
              onClick={() => setActiveGroup(activeGroup === "security" ? null : "security")}
              className={headerBtnClass}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-950/50 flex items-center justify-center">
                  <Lock className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">
                    Security
                  </h3>
                  <p className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6]">
                    Two-factor verification and account safety
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] transition-transform ${
                  activeGroup === "security" ? "rotate-90" : ""
                }`}
              />
            </button>

            {activeGroup === "security" && (
              <div className={bodyClass}>
                <div className="flex items-center justify-between">
                  <div className="pr-4">
                    <span className="text-xs font-semibold text-[#181C23] dark:text-[#E0E2ED] block">
                      Two-Factor Authentication
                    </span>
                    <span className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6] block">
                      Require a verification code before credential changes.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTwoFactor(!twoFactor);
                      addToast(
                        twoFactor
                          ? "Two-Factor authentication disabled."
                          : "Two-Factor authentication enabled.",
                        "success"
                      );
                    }}
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer flex items-center shrink-0 ${
                      twoFactor ? "bg-[#0A84FF]" : "bg-[#E0E2ED] dark:bg-[#31353D]"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                        twoFactor ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Group 6: AI Preferences */}
          <div className={cardClass}>
            <button
              type="button"
              onClick={() =>
                setActiveGroup(activeGroup === "ai-preferences" ? null : "ai-preferences")
              }
              className={headerBtnClass}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#E6F1FF] dark:bg-[#264778]/50 flex items-center justify-center">
                  <Cpu className="w-4 h-4 text-[#0A84FF] dark:text-[#AAC7FF]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">
                    AI Preferences
                  </h3>
                  <p className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6]">
                    Creativity slider and response style
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] transition-transform ${
                  activeGroup === "ai-preferences" ? "rotate-90" : ""
                }`}
              />
            </button>

            {activeGroup === "ai-preferences" && (
              <div className={bodyClass}>
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-[#181C23] dark:text-[#E0E2ED]">
                      Response Creativity
                    </span>
                    <span className="font-mono text-[#0A84FF] dark:text-[#3E90FF] font-bold">
                      {(aiCreativity / 100).toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={aiCreativity}
                    onChange={(e) => setAiCreativity(Number(e.target.value))}
                    className="w-full accent-[#0A84FF] h-1.5 bg-[#E0E2ED] dark:bg-[#31353D] rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-[#5B5E67] dark:text-[#C0C6D6] uppercase">
                    <span>Precise (0.1)</span>
                    <span>Creative (1.0)</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Group 7: Data & Storage */}
          <div className={cardClass}>
            <button
              type="button"
              onClick={() =>
                setActiveGroup(activeGroup === "data-storage" ? null : "data-storage")
              }
              className={headerBtnClass}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center">
                  <Database className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">
                    Data & Storage
                  </h3>
                  <p className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6]">
                    Export archives or clear local history
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] transition-transform ${
                  activeGroup === "data-storage" ? "rotate-90" : ""
                }`}
              />
            </button>

            {activeGroup === "data-storage" && (
              <div className={bodyClass}>
                <button
                  type="button"
                  onClick={() => {
                    addToast("Exporting workspace archives...", "info");
                    addToast("Workspace exported.", "success");
                  }}
                  className="w-full py-2.5 bg-white dark:bg-[#262A32] border border-[#E0E2ED] dark:border-[#31353D] rounded-full text-xs font-semibold text-[#181C23] dark:text-[#E0E2ED] hover:bg-[#EBEDF8] dark:hover:bg-[#31353D] transition-colors cursor-pointer text-center"
                >
                  Export Space Archives
                </button>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem(`aetrix_conversations_${userEmail || "guest"}`);
                    if (onClearChatHistory) {
                      onClearChatHistory();
                    }
                    addToast("Your chat history has been cleared.", "success");
                  }}
                  className="w-full py-2.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60 rounded-full text-xs font-semibold text-rose-600 dark:text-rose-400 transition-colors cursor-pointer text-center"
                >
                  Clear Chat History
                </button>
              </div>
            )}
          </div>

          {/* Group 8: Help & Support */}
          <div className={cardClass}>
            <button
              type="button"
              onClick={() =>
                setActiveGroup(activeGroup === "help-support" ? null : "help-support")
              }
              className={headerBtnClass}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-orange-50 dark:bg-orange-950/50 flex items-center justify-center">
                  <HelpCircle className="w-4 h-4 text-orange-500 dark:text-orange-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">
                    Help & Support
                  </h3>
                  <p className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6]">
                    Guidance and direct support
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] transition-transform ${
                  activeGroup === "help-support" ? "rotate-90" : ""
                }`}
              />
            </button>

            {activeGroup === "help-support" && (
              <div className={`${bodyClass} text-xs text-[#5B5E67] dark:text-[#C0C6D6] leading-relaxed`}>
                <p>Need help getting the most out of Aetrix AI?</p>
                <p>
                  Reach out to our team anytime at{" "}
                  <span className="text-[#0A84FF] font-semibold underline">support@aetrix.ai</span>
                </p>
                <button
                  type="button"
                  onClick={() => addToast("Support request started.", "info")}
                  className="w-full py-2.5 bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 rounded-full text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  Contact Support
                </button>
              </div>
            )}
          </div>

          {/* Group 9: About Aetrix AI */}
          <div className={cardClass}>
            <button
              type="button"
              onClick={() => setActiveGroup(activeGroup === "about" ? null : "about")}
              className={headerBtnClass}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#E6F1FF] dark:bg-[#264778]/50 flex items-center justify-center">
                  <Info className="w-4 h-4 text-[#0A84FF] dark:text-[#AAC7FF]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">
                    About Aetrix AI
                  </h3>
                  <p className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6]">
                    Leadership, release date, and version
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] transition-transform ${
                  activeGroup === "about" ? "rotate-90" : ""
                }`}
              />
            </button>

            {activeGroup === "about" && (
              <div className={`${bodyClass} space-y-2.5 text-xs text-[#5B5E67] dark:text-[#C0C6D6]`}>
                <div className="flex justify-between border-b border-[#E0E2ED] dark:border-[#31353D] pb-2">
                  <span>Version</span>
                  <span className="text-[#0A84FF] font-semibold">v2.50.14</span>
                </div>
                <div className="flex justify-between border-b border-[#E0E2ED] dark:border-[#31353D] pb-2">
                  <span>CEO</span>
                  <span className="text-[#181C23] dark:text-[#E0E2ED] font-semibold">
                    Thummala Mani
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#E0E2ED] dark:border-[#31353D] pb-2">
                  <span>Publish Date</span>
                  <span className="text-[#181C23] dark:text-[#E0E2ED] font-semibold">
                    9 Jun 2026
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#E0E2ED] dark:border-[#31353D] pb-2">
                  <span>Engine</span>
                  <span className="text-[#181C23] dark:text-[#E0E2ED] font-medium">
                    Aetrix Core
                  </span>
                </div>
                <div className="pt-1 text-[11px] text-[#5B5E67] dark:text-[#8B91A0] leading-normal text-center">
                  © 2026 Aetrix AI. CEO: Thummala Mani. Published 9 Jun 2026. All rights reserved.
                </div>
              </div>
            )}
          </div>

          {/* Group 10: Terms & Conditions */}
          <div className={cardClass}>
            <button
              type="button"
              onClick={() => setActiveGroup(activeGroup === "terms" ? null : "terms")}
              className={headerBtnClass}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center">
                  <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">
                    Terms & Conditions
                  </h3>
                  <p className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6]">
                    Usage guidelines and data policy
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] transition-transform ${
                  activeGroup === "terms" ? "rotate-90" : ""
                }`}
              />
            </button>

            {activeGroup === "terms" && (
              <div className={`${bodyClass} space-y-2.5 text-xs text-[#5B5E67] dark:text-[#C0C6D6] leading-relaxed`}>
                <p className="font-semibold text-[#181C23] dark:text-[#E0E2ED]">
                  Aetrix AI Terms of Use
                </p>
                <p>
                  1. <strong>Acceptable Use</strong>: Aetrix AI is designed to help with creative
                  work, learning, and everyday productivity. Please use it responsibly.
                </p>
                <p>
                  2. <strong>Data Safety</strong>: Your sessions and preferences are stored
                  securely and synced only with your account.
                </p>
                <p>
                  3. <strong>AI Responses</strong>: Outputs are powered by the Aetrix AI Engine.
                  Always verify critical information independently.
                </p>
              </div>
            )}
          </div>
        </div>

        {onLogout && (
          <button
            type="button"
            onClick={() => onLogout()}
            className="w-full h-[50px] rounded-full bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 mt-4"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        )}
      </main>
    </div>
  );
}
