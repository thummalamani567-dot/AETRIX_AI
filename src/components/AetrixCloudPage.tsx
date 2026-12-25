import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  Cloud,
  Pencil,
  Trash2,
  X,
  ArrowLeft,
  ArrowUp,
  MessageSquare,
  Check,
  RotateCcw,
  Sun,
  Moon,
} from "lucide-react";
import { AetrixCloudAvatar, AetrixCloudMark, CloudTint } from "./AetrixCloudAvatar";
import BottomNav from "./BottomNav";
import { useTheme } from "../context/ThemeContext";

export interface CustomAssistant {
  id: string;
  name: string;
  role: string;
  tone: "Friendly" | "Professional" | "Concise" | "Creative" | "Tutor";
  tint: CloudTint;
  greeting: string;
  instructions: string;
  createdAt: number;
}

interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
}

interface AetrixCloudPageProps {
  userEmail: string;
  onOpenHome: () => void;
  onOpenLibrary: () => void;
  addToast: (message: string, type?: "success" | "error" | "info") => void;
}

const TONE_OPTIONS: CustomAssistant["tone"][] = [
  "Friendly",
  "Professional",
  "Concise",
  "Creative",
  "Tutor",
];

const TINT_OPTIONS: { id: CloudTint; label: string; swatch: string }[] = [
  { id: "blue", label: "Azure", swatch: "#0A84FF" },
  { id: "sky", label: "Sky", swatch: "#3AA8FF" },
  { id: "cobalt", label: "Cobalt", swatch: "#1E6BFF" },
  { id: "indigo", label: "Indigo", swatch: "#4B6BFF" },
  { id: "teal", label: "Ocean", swatch: "#18B0D9" },
];

function getStorageKey(userEmail: string) {
  return `aetrix_custom_assistants_${userEmail || "guest"}`;
}

function getChatKey(userEmail: string, assistantId: string) {
  return `aetrix_assistant_chat_${userEmail || "guest"}_${assistantId}`;
}

export default function AetrixCloudPage({
  userEmail,
  onOpenHome,
  onOpenLibrary,
  addToast,
}: AetrixCloudPageProps) {
  const { theme, toggleTheme } = useTheme();
  const storageKey = getStorageKey(userEmail);

  const [assistants, setAssistants] = useState<CustomAssistant[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setAssistants(raw ? JSON.parse(raw) : []);
    } catch {
      setAssistants([]);
    }
  }, [storageKey]);

  const persistAssistants = (next: CustomAssistant[]) => {
    setAssistants(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  // Builder Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [tone, setTone] = useState<CustomAssistant["tone"]>("Friendly");
  const [tint, setTint] = useState<CloudTint>("blue");
  const [greeting, setGreeting] = useState("");
  const [instructions, setInstructions] = useState("");

  // Delete Confirm State
  const [deleteTarget, setDeleteTarget] = useState<CustomAssistant | null>(null);

  // Active Chat State
  const [activeAssistant, setActiveAssistant] = useState<CustomAssistant | null>(null);
  const [chatMessages, setChatMessages] = useState<AssistantMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isSending]);

  const openCreateModal = () => {
    setEditingId(null);
    setName("");
    setRole("");
    setTone("Friendly");
    setTint("blue");
    setGreeting("");
    setInstructions("");
    setIsModalOpen(true);
  };

  const openEditModal = (assistant: CustomAssistant) => {
    setEditingId(assistant.id);
    setName(assistant.name);
    setRole(assistant.role);
    setTone(assistant.tone);
    setTint(assistant.tint);
    setGreeting(assistant.greeting);
    setInstructions(assistant.instructions);
    setIsModalOpen(true);
  };

  const handleSaveAssistant = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      addToast("Please enter a name for your assistant.", "error");
      return;
    }

    const finalRole = role.trim() || "Personal AI Assistant";
    const finalGreeting =
      greeting.trim() || `Hi! I'm ${trimmedName}. How can I help you today?`;
    const finalInstructions =
      instructions.trim() ||
      `Act as ${trimmedName}, a ${tone.toLowerCase()} assistant focused on: ${finalRole}.`;

    if (editingId) {
      const updated = assistants.map((a) =>
        a.id === editingId
          ? {
              ...a,
              name: trimmedName,
              role: finalRole,
              tone,
              tint,
              greeting: finalGreeting,
              instructions: finalInstructions,
            }
          : a
      );
      persistAssistants(updated);
      if (activeAssistant?.id === editingId) {
        const refreshed = updated.find((a) => a.id === editingId) || null;
        setActiveAssistant(refreshed);
      }
      addToast(`Updated "${trimmedName}".`, "success");
    } else {
      const created: CustomAssistant = {
        id: `asst-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        name: trimmedName,
        role: finalRole,
        tone,
        tint,
        greeting: finalGreeting,
        instructions: finalInstructions,
        createdAt: Date.now(),
      };
      persistAssistants([created, ...assistants]);
      addToast(`Created "${trimmedName}".`, "success");
    }

    setIsModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const next = assistants.filter((a) => a.id !== deleteTarget.id);
    persistAssistants(next);
    try {
      localStorage.removeItem(getChatKey(userEmail, deleteTarget.id));
    } catch {
      // Ignore
    }
    if (activeAssistant?.id === deleteTarget.id) {
      setActiveAssistant(null);
      setChatMessages([]);
    }
    addToast(`Deleted "${deleteTarget.name}".`, "info");
    setDeleteTarget(null);
  };

  const handleOpenChat = (assistant: CustomAssistant) => {
    setActiveAssistant(assistant);
    try {
      const saved = localStorage.getItem(getChatKey(userEmail, assistant.id));
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setChatMessages(parsed);
          return;
        }
      }
    } catch {
      // Fallback to fresh greeting
    }
    setChatMessages([
      {
        id: `msg-greet-${Date.now()}`,
        role: "assistant",
        content: assistant.greeting,
        createdAt: Date.now(),
      },
    ]);
  };

  const saveChatHistory = (assistantId: string, nextMessages: AssistantMessage[]) => {
    setChatMessages(nextMessages);
    try {
      localStorage.setItem(getChatKey(userEmail, assistantId), JSON.stringify(nextMessages));
    } catch {
      // Ignore
    }
  };

  const handleResetChat = () => {
    if (!activeAssistant) return;
    const fresh: AssistantMessage[] = [
      {
        id: `msg-greet-${Date.now()}`,
        role: "assistant",
        content: activeAssistant.greeting,
        createdAt: Date.now(),
      },
    ];
    saveChatHistory(activeAssistant.id, fresh);
    addToast("Conversation cleared.", "info");
  };

  const handleSendChat = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeAssistant || !chatInput.trim() || isSending) return;

    const text = chatInput.trim();
    setChatInput("");

    const userMsg: AssistantMessage = {
      id: `msg-u-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: Date.now(),
    };

    const nextHistory = [...chatMessages, userMsg];
    saveChatHistory(activeAssistant.id, nextHistory);
    setIsSending(true);

    try {
      const customSystemInstruction = [
        `Assistant Name: ${activeAssistant.name}`,
        `Role: ${activeAssistant.role}`,
        `Preferred Tone: ${activeAssistant.tone}`,
        `Custom Instructions: ${activeAssistant.instructions}`,
      ].join("\n");

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          customSystemInstruction,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || "Unable to reach assistant right now.");
      }

      const data = await res.json();
      const replyText =
        data?.response || data?.text || "I'm here and ready to help—could you rephrase that?";

      const assistantMsg: AssistantMessage = {
        id: `msg-a-${Date.now()}`,
        role: "assistant",
        content: replyText,
        createdAt: Date.now(),
      };
      saveChatHistory(activeAssistant.id, [...nextHistory, assistantMsg]);
    } catch (err: any) {
      const fallbackMsg: AssistantMessage = {
        id: `msg-e-${Date.now()}`,
        role: "assistant",
        content: err?.message || "Something went wrong while replying. Please try again.",
        createdAt: Date.now(),
      };
      saveChatHistory(activeAssistant.id, [...nextHistory, fallbackMsg]);
      addToast("Could not get a response from your assistant.", "error");
    } finally {
      setIsSending(false);
    }
  };

  // Embedded Live Chat View with Selected Custom Assistant
  if (activeAssistant) {
    return (
      <div
        className="w-full h-[100dvh] max-h-[100dvh] flex flex-col bg-white dark:bg-[#10131B] text-[#181C23] dark:text-[#E0E2ED] font-sans overflow-hidden transition-colors duration-200"
        id="aetrix-cloud-chat"
      >
        <header className="h-[64px] shrink-0 px-4 sm:px-6 flex items-center justify-between border-b border-[#E0E2ED]/80 dark:border-[#31353D]/80 bg-white/95 dark:bg-[#10131B]/95 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveAssistant(null)}
              aria-label="Back to Cloud assistants"
              className="w-10 h-10 rounded-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] flex items-center justify-center text-[#181C23] dark:text-[#E0E2ED] hover:bg-[#EBEDF8] dark:hover:bg-[#262A32] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-[18px] h-[18px]" />
            </button>
            <AetrixCloudAvatar
              size={38}
              tint={activeAssistant.tint}
              floating={false}
              mood={isSending ? "thinking" : "idle"}
            />
            <div className="min-w-0">
              <h1 className="text-[15px] font-semibold leading-tight truncate font-display">
                {activeAssistant.name}
              </h1>
              <p className="text-[12px] text-[#5B5E67] dark:text-[#C0C6D6] truncate">
                {activeAssistant.role} · {activeAssistant.tone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetChat}
              aria-label="Clear chat"
              title="Reset conversation"
              className="w-10 h-10 rounded-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] flex items-center justify-center text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white hover:bg-[#EBEDF8] dark:hover:bg-[#262A32] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-[17px] h-[17px]" />
            </button>
            <button
              type="button"
              onClick={() => openEditModal(activeAssistant)}
              aria-label="Edit assistant"
              title="Edit assistant"
              className="w-10 h-10 rounded-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] flex items-center justify-center text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#0A84FF] hover:bg-[#EBEDF8] dark:hover:bg-[#262A32] transition-colors cursor-pointer"
            >
              <Pencil className="w-[16px] h-[16px]" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="w-10 h-10 rounded-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] flex items-center justify-center text-[#181C23] dark:text-[#E0E2ED] hover:bg-[#EBEDF8] dark:hover:bg-[#262A32] transition-colors cursor-pointer"
            >
              {theme === "dark" ? <Sun className="w-[17px] h-[17px]" /> : <Moon className="w-[17px] h-[17px]" />}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
          <div className="max-w-2xl mx-auto space-y-5">
            {chatMessages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`flex items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser && (
                    <div className="mt-0.5 shrink-0">
                      <AetrixCloudAvatar
                        size={30}
                        tint={activeAssistant.tint}
                        floating={false}
                      />
                    </div>
                  )}
                  <div
                    className={
                      isUser
                        ? "max-w-[82%] rounded-[22px] rounded-br-md px-4 py-2.5 bg-[#0A84FF] text-white text-[14.5px] leading-relaxed whitespace-pre-wrap break-words"
                        : "max-w-[85%] rounded-[22px] rounded-bl-md px-4 py-3 bg-[#F4F5F7] dark:bg-[#1C2027] text-[#181C23] dark:text-[#E0E2ED] border border-[#E0E2ED]/80 dark:border-[#31353D]/80 text-[14.5px] leading-relaxed whitespace-pre-wrap break-words"
                    }
                  >
                    {msg.content}
                  </div>
                </motion.div>
              );
            })}

            {isSending && (
              <div className="flex items-center gap-3">
                <AetrixCloudAvatar
                  size={30}
                  tint={activeAssistant.tint}
                  mood="thinking"
                  floating={false}
                />
                <div className="px-4 py-2.5 rounded-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0A84FF] animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0A84FF] animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0A84FF] animate-bounce [animation-delay:240ms]" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </main>

        <div className="shrink-0 px-4 sm:px-6 py-3 bg-white dark:bg-[#10131B] border-t border-[#E0E2ED]/50 dark:border-[#31353D]/50">
          <form
            onSubmit={handleSendChat}
            className="max-w-2xl mx-auto flex items-center gap-2 bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-full pl-5 pr-2 py-1.5 focus-within:border-[#0A84FF] transition-colors"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`Message ${activeAssistant.name}...`}
              className="flex-1 bg-transparent outline-none text-[14.5px] text-[#181C23] dark:text-[#E0E2ED] placeholder-[#5B5E67] dark:placeholder-[#8B91A0] py-1.5"
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || isSending}
              aria-label="Send message"
              className="w-9 h-9 rounded-full bg-[#0A84FF] hover:bg-[#0073E0] disabled:bg-[#E0E2ED] dark:disabled:bg-[#31353D] text-white disabled:text-[#5B5E67] dark:disabled:text-[#8B91A0] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <ArrowUp className="w-4 h-4 stroke-[2.4]" />
            </button>
          </form>
        </div>

        <BottomNav
          activeTab="cloud"
          onSelectTab={(tab) => {
            if (tab === "home") onOpenHome();
            else if (tab === "library") onOpenLibrary();
            else setActiveAssistant(null);
          }}
        />
      </div>
    );
  }

  return (
    <div
      className="w-full h-[100dvh] max-h-[100dvh] flex flex-col bg-white dark:bg-[#10131B] text-[#181C23] dark:text-[#E0E2ED] font-sans overflow-hidden relative transition-colors duration-200"
      id="aetrix-cloud-page"
    >
      {/* Subtle Sky Bloom */}
      <div className="fixed inset-x-0 top-0 h-[38vh] pointer-events-none aetrix-sky-soft z-0" />

      {/* Minimal Top Bar */}
      <header className="h-[64px] shrink-0 px-5 sm:px-6 flex items-center justify-between relative z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] flex items-center justify-center">
            <AetrixCloudMark className="w-5 h-5" variant="blue" />
          </div>
          <span className="font-display text-[17px] tracking-tight text-[#181C23] dark:text-[#E0E2ED]">
            Cloud
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            id="cloud-theme-toggle"
            className="w-10 h-10 rounded-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] flex items-center justify-center text-[#181C23] dark:text-[#E0E2ED] hover:bg-[#EBEDF8] dark:hover:bg-[#262A32] transition-colors cursor-pointer"
          >
            {theme === "dark" ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            id="cloud-new-assistant-btn"
            className="h-10 px-4 rounded-full bg-[#0A84FF] hover:bg-[#0073E0] text-white text-[13px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-[0_6px_18px_rgba(10,132,255,0.28)]"
          >
            <Plus className="w-4 h-4 stroke-[2.4]" />
            <span>New</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-5 sm:px-6 pb-8 relative z-10">
        <div className="max-w-3xl mx-auto">
          {assistants.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, ease: [0.2, 0, 0, 1] }}
              className="min-h-[62vh] flex flex-col items-center justify-center text-center px-4"
              id="cloud-empty-state"
            >
              <AetrixCloudAvatar size={120} mood="greeting" tint="blue" floating={true} />
              <h1 className="font-display text-[26px] sm:text-[28px] tracking-tight text-[#181C23] dark:text-[#E0E2ED] mt-5">
                Build your own assistant
              </h1>
              <p className="text-[14.5px] text-[#5B5E67] dark:text-[#C0C6D6] max-w-sm mt-2 leading-relaxed">
                Create a custom AI helper with its own name, tone, color, and instructions.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                id="cloud-create-first-btn"
                className="mt-7 h-12 px-7 rounded-full bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 text-white text-[14px] font-semibold inline-flex items-center gap-2 transition-all cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4 stroke-[2.4]" />
                <span>Create Assistant</span>
              </button>
            </motion.div>
          ) : (
            <div className="pt-3 space-y-6">
              <div>
                <h1 className="font-display text-[24px] sm:text-[28px] tracking-tight text-[#181C23] dark:text-[#E0E2ED]">
                  Your Assistants
                </h1>
                <p className="text-[13.5px] text-[#5B5E67] dark:text-[#C0C6D6] mt-0.5">
                  Tap any assistant to start chatting or customize its behavior.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {assistants.map((assistant) => (
                  <motion.div
                    key={assistant.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-[24px] bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] p-5 flex flex-col justify-between gap-4 transition-colors hover:border-[#0A84FF]/60"
                  >
                    <div className="flex items-start gap-3.5">
                      <AetrixCloudAvatar
                        size={54}
                        tint={assistant.tint}
                        floating={false}
                      />
                      <div className="min-w-0 flex-1">
                        <h2 className="font-display text-[17px] text-[#181C23] dark:text-[#E0E2ED] truncate">
                          {assistant.name}
                        </h2>
                        <p className="text-[13px] text-[#5B5E67] dark:text-[#C0C6D6] line-clamp-2 mt-0.5">
                          {assistant.role}
                        </p>
                        <p className="text-[11px] font-medium text-[#0A84FF] mt-1.5">
                          {assistant.tone}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleOpenChat(assistant)}
                        className="flex-1 h-10 rounded-full bg-[#0A84FF] hover:bg-[#0073E0] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>Chat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(assistant)}
                        aria-label={`Edit ${assistant.name}`}
                        className="w-10 h-10 rounded-full bg-white dark:bg-[#262A32] border border-[#E0E2ED] dark:border-[#31353D] text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(assistant)}
                        aria-label={`Delete ${assistant.name}`}
                        className="w-10 h-10 rounded-full bg-white dark:bg-[#262A32] border border-[#E0E2ED] dark:border-[#31353D] text-[#5B5E67] dark:text-[#C0C6D6] hover:text-rose-500 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Bottom 3-Section Navigation */}
      <BottomNav
        activeTab="cloud"
        onSelectTab={(tab) => {
          if (tab === "home") onOpenHome();
          else if (tab === "library") onOpenLibrary();
        }}
      />

      {/* Create / Edit Assistant Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-[#10131B]/50 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
              className="relative z-10 w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#181C23] border border-[#E0E2ED] dark:border-[#31353D] rounded-t-[28px] sm:rounded-[28px] p-6 shadow-2xl"
              role="dialog"
              aria-modal="true"
              aria-labelledby="cloud-modal-title"
            >
              <div className="flex items-center justify-between mb-5">
                <h2
                  id="cloud-modal-title"
                  className="font-display text-[20px] text-[#181C23] dark:text-[#E0E2ED] flex items-center gap-2"
                >
                  <Cloud className="w-5 h-5 text-[#0A84FF]" />
                  <span>{editingId ? "Edit Assistant" : "Create Assistant"}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Close modal"
                  className="w-9 h-9 rounded-full bg-[#F4F5F7] dark:bg-[#262A32] text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveAssistant} className="space-y-4">
                {/* Live Avatar Preview & Blue Tint Picker */}
                <div className="flex items-center gap-4 p-4 rounded-[20px] bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D]">
                  <AetrixCloudAvatar size={64} tint={tint} floating={false} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-medium text-[#5B5E67] dark:text-[#C0C6D6] mb-2">
                      Cloud Color
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      {TINT_OPTIONS.map((opt) => {
                        const selected = tint === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setTint(opt.id)}
                            aria-label={opt.label}
                            className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                              selected
                                ? "ring-2 ring-offset-2 ring-[#0A84FF] dark:ring-offset-[#1C2027] scale-105"
                                : "hover:scale-105"
                            }`}
                            style={{ backgroundColor: opt.swatch }}
                          >
                            {selected && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium text-[#5B5E67] dark:text-[#C0C6D6] pl-1">
                    Assistant Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Study Buddy, Code Mentor"
                    className="w-full h-11 rounded-[16px] bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] px-4 text-[14px] text-[#181C23] dark:text-[#E0E2ED] placeholder-[#5B5E67]/70 dark:placeholder-[#8B91A0] outline-none focus:border-[#0A84FF]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium text-[#5B5E67] dark:text-[#C0C6D6] pl-1">
                    Short Role
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Helps me plan daily tasks and summarize notes"
                    className="w-full h-11 rounded-[16px] bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] px-4 text-[14px] text-[#181C23] dark:text-[#E0E2ED] placeholder-[#5B5E67]/70 dark:placeholder-[#8B91A0] outline-none focus:border-[#0A84FF]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium text-[#5B5E67] dark:text-[#C0C6D6] pl-1">
                    Tone
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {TONE_OPTIONS.map((t) => {
                      const active = tone === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTone(t)}
                          className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium border transition-colors cursor-pointer ${
                            active
                              ? "bg-[#0A84FF] border-[#0A84FF] text-white"
                              : "bg-[#F4F5F7] dark:bg-[#1C2027] border-[#E0E2ED] dark:border-[#31353D] text-[#5B5E67] dark:text-[#C0C6D6] hover:border-[#0A84FF]"
                          }`}
                        >
                          {t}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium text-[#5B5E67] dark:text-[#C0C6D6] pl-1">
                    Greeting Message
                  </label>
                  <input
                    type="text"
                    value={greeting}
                    onChange={(e) => setGreeting(e.target.value)}
                    placeholder="Hi! What should we work on today?"
                    className="w-full h-11 rounded-[16px] bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] px-4 text-[14px] text-[#181C23] dark:text-[#E0E2ED] placeholder-[#5B5E67]/70 dark:placeholder-[#8B91A0] outline-none focus:border-[#0A84FF]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium text-[#5B5E67] dark:text-[#C0C6D6] pl-1">
                    Instructions
                  </label>
                  <textarea
                    rows={3}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Describe how your assistant should think, answer, and format replies..."
                    className="w-full rounded-[16px] bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] px-4 py-3 text-[14px] text-[#181C23] dark:text-[#E0E2ED] placeholder-[#5B5E67]/70 dark:placeholder-[#8B91A0] outline-none focus:border-[#0A84FF] resize-none"
                  />
                </div>

                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 h-11 rounded-full bg-[#F4F5F7] dark:bg-[#262A32] text-[#181C23] dark:text-[#E0E2ED] text-[14px] font-medium hover:bg-[#EBEDF8] dark:hover:bg-[#31353D] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 h-11 rounded-full bg-[#0A84FF] hover:bg-[#0073E0] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                  >
                    {editingId ? "Save Changes" : "Create Assistant"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteTarget(null)}
              className="absolute inset-0 bg-[#10131B]/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 w-full max-w-sm rounded-[24px] bg-white dark:bg-[#181C23] border border-[#E0E2ED] dark:border-[#31353D] p-6 shadow-2xl space-y-4"
            >
              <h3 className="font-display text-[18px] text-[#181C23] dark:text-[#E0E2ED]">
                Delete "{deleteTarget.name}"?
              </h3>
              <p className="text-[13.5px] text-[#5B5E67] dark:text-[#C0C6D6]">
                This removes the assistant and its saved chat history on this device.
              </p>
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="flex-1 h-10 rounded-full bg-[#F4F5F7] dark:bg-[#262A32] text-[#181C23] dark:text-[#E0E2ED] text-[13px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="flex-1 h-10 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[13px] font-semibold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
