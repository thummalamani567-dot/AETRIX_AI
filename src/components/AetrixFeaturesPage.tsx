import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ArrowLeft, Search, MessageSquare, Languages, FileText, 
  Code2, FileUser, FileSpreadsheet, Terminal, GraduationCap, 
  ChevronRight, LayoutGrid, X
} from "lucide-react";
import { AetrixCloudMark } from "./AetrixCloudAvatar";
import PremiumSpaceBackground from "./PremiumSpaceBackground";

interface ToolItem {
  id: string;
  name: string;
  desc: string;
  icon: React.ComponentType<any>;
  color: string;
  borderColor: string;
  bgGlow: string;
  btnBorder: string;
}

interface AetrixFeaturesPageProps {
  onBack: () => void;
  onSelectTool: (toolId: string) => void;
  userName?: string;
}

// Subtle floating particle helper
const particles = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  size: Math.random() * 3 + 1,
  x: Math.random() * 100,
  y: Math.random() * 100,
  duration: Math.random() * 15 + 15,
  delay: Math.random() * -20,
}));

function formatChatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }
  
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function AetrixFeaturesPage({ onBack, onSelectTool, userName = "Aetrix User" }: AetrixFeaturesPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCardId, setActiveCardId] = useState<string | null>(null);

  const userEmail = localStorage.getItem("aetrix_user_email") || "guest";
  const historyKey = `aetrix_features_history_${userEmail}`;

  const [recentChats, setRecentChats] = useState<any[]>([]);
  const [toasts, setToasts] = useState<{ id: string; message: string; type: "success" | "error" | "info" }[]>([]);

  // Long press & Context Menu state
  const [pressTimer, setPressTimer] = useState<any>(null);
  const [hasLongPressed, setHasLongPressed] = useState(false);
  const [selectedConvForMenu, setSelectedConvForMenu] = useState<any | null>(null);
  const [isConvMenuOpen, setIsConvMenuOpen] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [renameTitle, setRenameTitle] = useState("");
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [convToDeleteId, setConvToDeleteId] = useState<string | null>(null);

  // Load history from localStorage on mount and when user session changes
  useEffect(() => {
    try {
      const stored = localStorage.getItem(historyKey);
      if (stored) {
        setRecentChats(JSON.parse(stored));
      } else {
        setRecentChats([]);
      }
    } catch (e) {
      console.error("Failed to load history", e);
      setRecentChats([]);
    }
  }, [historyKey]);

  const addToast = (message: string, type: "success" | "error" | "info" = "success") => {
    if (type !== "error") return;
    const clean = message.trim();
    if (!clean) return;
    const id = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    setToasts((prev) => {
      if (prev.some((t) => t.message === clean)) return prev;
      const next = [...prev, { id, message: clean, type }];
      return next.length > 2 ? next.slice(next.length - 2) : next;
    });
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const handleCardClick = (toolId: string) => {
    if (activeCardId) return;
    setActiveCardId(toolId);
    
    // Clear active conversation pointer so they start a fresh session
    try {
      localStorage.removeItem(`aetrix_active_conv_${toolId}`);
    } catch (e) {
      console.error(e);
    }

    setTimeout(() => {
      onSelectTool(toolId);
    }, 600);
  };

  const startPress = (chat: any) => {
    setHasLongPressed(false);
    const timer = setTimeout(() => {
      setHasLongPressed(true);
      setSelectedConvForMenu(chat);
      setIsConvMenuOpen(true);
    }, 600);
    setPressTimer(timer);
  };

  const endPress = (chat: any, e: React.MouseEvent | React.TouchEvent) => {
    if (pressTimer) {
      clearTimeout(pressTimer);
      setPressTimer(null);
    }
  };

  const handleClickChat = (chat: any) => {
    if (hasLongPressed) {
      setHasLongPressed(false);
      return;
    }
    // Set active conversation pointer in localStorage so the tool page loads it
    try {
      localStorage.setItem(`aetrix_active_conv_${chat.toolId}`, chat.id);
    } catch (e) {
      console.error(e);
    }
    onSelectTool(chat.toolId);
  };

  const handleRenameSave = () => {
    if (!renameTitle.trim() || !selectedConvForMenu) return;

    const updatedChats = recentChats.map((c) => {
      if (c.id === selectedConvForMenu.id) {
        return { ...c, title: renameTitle.trim(), updatedAt: Date.now() };
      }
      return c;
    });

    setRecentChats(updatedChats);
    try {
      localStorage.setItem(historyKey, JSON.stringify(updatedChats));
    } catch (err) {
      console.error(err);
    }

    setIsRenameOpen(false);
    setSelectedConvForMenu(null);
    addToast("Conversation renamed", "success");
  };

  const handleDeleteConversation = (id: string) => {
    const updatedChats = recentChats.filter((c) => c.id !== id);
    setRecentChats(updatedChats);
    try {
      localStorage.setItem(historyKey, JSON.stringify(updatedChats));
      const chatToDelete = recentChats.find((c) => c.id === id);
      if (chatToDelete) {
        localStorage.removeItem(`aetrix_active_conv_${chatToDelete.toolId}`);
      }
    } catch (err) {
      console.error(err);
    }
    addToast("Conversation deleted", "success");
  };

  // Define tools details exactly as in the visual reference
  const allToolsList: ToolItem[] = [
    {
      id: "chat",
      name: "AI Chat",
      desc: "Smart conversations for anything",
      icon: MessageSquare,
      color: "text-white bg-gradient-to-br from-purple-700 via-purple-600 to-fuchsia-500 shadow-[0_0_20px_rgba(168,85,247,0.4)]",
      borderColor: "group-hover:border-purple-500/50 hover:border-purple-500/80",
      bgGlow: "group-hover:shadow-[0_0_35px_rgba(168,85,247,0.3)]",
      btnBorder: "border-purple-500/40 text-purple-400 hover:text-white hover:bg-purple-600 hover:border-purple-500 hover:shadow-[0_0_15px_rgba(168,85,247,0.5)]"
    },
    {
      id: "translate",
      name: "Translate AI",
      desc: "Translate text in 100+ languages",
      icon: Languages,
      color: "text-white bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 shadow-[0_0_20px_rgba(59,130,246,0.4)]",
      borderColor: "group-hover:border-blue-500/50 hover:border-blue-500/80",
      bgGlow: "group-hover:shadow-[0_0_35px_rgba(59,130,246,0.3)]",
      btnBorder: "border-blue-500/40 text-blue-400 hover:text-white hover:bg-blue-600 hover:border-blue-500 hover:shadow-[0_0_15px_rgba(59,130,246,0.5)]"
    },
    {
      id: "summarizer",
      name: "Summarizer AI",
      desc: "Summarize any text instantly",
      icon: FileText,
      color: "text-white bg-gradient-to-br from-emerald-600 via-emerald-500 to-green-500 shadow-[0_0_20px_rgba(16,185,129,0.4)]",
      borderColor: "group-hover:border-emerald-500/50 hover:border-emerald-500/80",
      bgGlow: "group-hover:shadow-[0_0_35px_rgba(16,185,129,0.3)]",
      btnBorder: "border-emerald-500/40 text-emerald-400 hover:text-white hover:bg-emerald-600 hover:border-emerald-500 hover:shadow-[0_0_15px_rgba(16,185,129,0.5)]"
    },
    {
      id: "cody",
      name: "Cody Helper AI",
      desc: "Generate, debug & explain code",
      icon: Code2,
      color: "text-white bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-500 shadow-[0_0_20px_rgba(99,102,241,0.4)]",
      borderColor: "group-hover:border-indigo-500/50 hover:border-indigo-500/80",
      bgGlow: "group-hover:shadow-[0_0_35px_rgba(99,102,241,0.3)]",
      btnBorder: "border-indigo-500/40 text-indigo-400 hover:text-white hover:bg-indigo-600 hover:border-indigo-500 hover:shadow-[0_0_15px_rgba(99,102,241,0.5)]"
    },
    {
      id: "resume",
      name: "Resume AI",
      desc: "Create professional resumes",
      icon: FileUser,
      color: "text-white bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500 shadow-[0_0_20px_rgba(249,115,22,0.4)]",
      borderColor: "group-hover:border-orange-500/50 hover:border-orange-500/80",
      bgGlow: "group-hover:shadow-[0_0_35px_rgba(249,115,22,0.3)]",
      btnBorder: "border-orange-500/40 text-orange-400 hover:text-white hover:bg-orange-600 hover:border-orange-500 hover:shadow-[0_0_15px_rgba(249,115,22,0.5)]"
    },
    {
      id: "pdf",
      name: "PDF Assistant AI",
      desc: "Ask, analyze & summarize PDFs",
      icon: FileSpreadsheet,
      color: "text-white bg-gradient-to-br from-red-700 via-red-600 to-rose-500 shadow-[0_0_20px_rgba(239,68,68,0.4)]",
      borderColor: "group-hover:border-red-500/50 hover:border-red-500/80",
      bgGlow: "group-hover:shadow-[0_0_35px_rgba(239,68,68,0.3)]",
      btnBorder: "border-red-500/40 text-red-400 hover:text-white hover:bg-red-600 hover:border-red-500 hover:shadow-[0_0_15px_rgba(239,68,68,0.5)]"
    },
    {
      id: "code-gen",
      name: "Generate Code AI",
      desc: "Generate code in any programming language",
      icon: Terminal,
      color: "text-white bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-500 shadow-[0_0_20px_rgba(20,184,166,0.4)]",
      borderColor: "group-hover:border-teal-500/50 hover:border-teal-500/80",
      bgGlow: "group-hover:shadow-[0_0_35px_rgba(20,184,166,0.3)]",
      btnBorder: "border-teal-500/40 text-teal-400 hover:text-white hover:bg-teal-600 hover:border-teal-500 hover:shadow-[0_0_15px_rgba(20,184,166,0.5)]"
    },
    {
      id: "study",
      name: "Study Helper AI",
      desc: "Learn, solve & understand better",
      icon: GraduationCap,
      color: "text-white bg-gradient-to-br from-sky-600 via-cyan-500 to-blue-500 shadow-[0_0_20px_rgba(14,165,233,0.4)]",
      borderColor: "group-hover:border-sky-500/50 hover:border-sky-500/80",
      bgGlow: "group-hover:shadow-[0_0_35px_rgba(14,165,233,0.3)]",
      btnBorder: "border-[#00BFFF]/40 text-[#00BFFF] hover:text-white hover:bg-[#00BFFF]/60 hover:border-[#00BFFF] hover:shadow-[0_0_15px_rgba(0,191,255,0.5)]"
    }
  ];


  const filteredAll = allToolsList.filter(t => 
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    t.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full h-[100dvh] max-h-[100dvh] bg-white dark:bg-[#10131B] text-[#181C23] dark:text-[#E0E2ED] font-sans overflow-x-hidden overflow-y-auto relative transition-colors duration-200" id="aetrix-features-page">
      <PremiumSpaceBackground />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 md:px-8 py-6 pb-20 relative z-10">
        
        {/* Header Bar */}
        <header className="flex items-center justify-between mb-8" id="features-header">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-[#E6F1FF] dark:bg-[#1C2027] border border-transparent dark:border-[#31353D] flex items-center justify-center">
              <AetrixCloudMark className="w-6 h-6" variant="blue" />
            </div>
            <span className="font-bold tracking-tight text-base text-[#181C23] dark:text-[#E0E2ED] font-display">
              Aetrix <span className="text-[#0A84FF]">AI</span>
            </span>
          </div>

          <button 
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] flex items-center justify-center text-[#181C23] dark:text-[#E0E2ED] hover:bg-[#EBEDF8] dark:hover:bg-[#262A32] transition-all cursor-pointer shadow-xs"
            title="Back to Chat"
            id="features-back-btn"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </header>

        {/* Greeting Banner */}
        <div className="mb-7" id="hello-banner">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-[#181C23] dark:text-[#E0E2ED] font-display">
            Hello, {userName}
          </h1>
          <p className="text-[#5B5E67] dark:text-[#C0C6D6] text-sm mt-1">Pick a tool to get started.</p>
        </div>

        {/* Search Input Box */}
        <div className="relative mb-9" id="search-container">
          <Search className="w-5 h-5 text-[#5B5E67] dark:text-[#8B91A0] absolute left-4.5 top-3.5" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tools..." 
            className="w-full h-12 bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-full pl-12 pr-14 text-sm text-[#181C23] dark:text-[#E0E2ED] placeholder-[#5B5E67] dark:placeholder-[#8B91A0] outline-none focus:border-[#0A84FF] shadow-xs transition-all"
            id="search-input"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery("")}
              className="absolute right-4 top-3.5 text-xs font-medium text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {/* Tools Grid */}
        <section className="mb-12" id="all-tools-section">
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#5B5E67] dark:text-[#C0C6D6] mb-5 flex items-center gap-1.5">
            <LayoutGrid className="w-3.5 h-3.5 text-[#0A84FF]" />
            <span>Tools</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5" id="tools-grid-3cols">
            {filteredAll.map((tool) => {
              const Icon = tool.icon;
              const isActive = activeCardId === tool.id;
              return (
                <motion.div
                  key={`tool-wrapper-${tool.id}`}
                  onClick={() => handleCardClick(tool.id)}
                  animate={isActive ? { y: -4, scale: 0.99 } : { y: 0, scale: 1 }}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className={`group relative rounded-[24px] bg-white dark:bg-[#1C2027] border p-5 flex flex-col items-center justify-between text-center cursor-pointer select-none shadow-[0_8px_24px_rgba(15,23,42,0.05)] transition-all ${
                    isActive ? "border-[#0A84FF] ring-2 ring-[#0A84FF]/20" : "border-[#E0E2ED] dark:border-[#31353D] hover:border-[#0A84FF]/60"
                  }`}
                >
                  <div className="flex flex-col items-center w-full">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 bg-[#E6F1FF] dark:bg-[#264778]/50 text-[#0A84FF] dark:text-[#AAC7FF] group-hover:bg-[#0A84FF] group-hover:text-white transition-all duration-200">
                      <Icon className="w-7 h-7" />
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-[#181C23] dark:text-[#E0E2ED] mb-1 leading-tight">
                      {tool.name}
                    </h3>

                    <p className="text-[#5B5E67] dark:text-[#C0C6D6] text-xs leading-relaxed line-clamp-2 mb-5">
                      {tool.desc}
                    </p>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCardClick(tool.id);
                    }}
                    className="w-full py-2 px-4 rounded-full text-xs font-semibold bg-[#141416] dark:bg-[#0A84FF] text-white hover:bg-[#0A84FF] dark:hover:bg-[#0073E0] transition-colors cursor-pointer"
                  >
                    Open
                  </button>
                </motion.div>
              );
            })}
            {filteredAll.length === 0 && (
              <div className="col-span-full py-10 text-center text-[#5B5E67] dark:text-[#C0C6D6] text-sm">
                No tools found matching your search.
              </div>
            )}
          </div>
        </section>

        {/* Recent Chats Section */}
        {!searchQuery && (
          <section id="recent-chats-section">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#5B5E67] dark:text-[#C0C6D6] mb-4">
              Recent Chats
            </h2>
            <div className="rounded-[24px] border border-[#E0E2ED] dark:border-[#31353D] bg-white dark:bg-[#1C2027] overflow-hidden divide-y divide-[#E0E2ED]/70 dark:divide-[#31353D] shadow-[0_6px_20px_rgba(15,23,42,0.03)]">
              {recentChats.length === 0 ? (
                <div className="p-8 text-center flex flex-col items-center justify-center min-h-[140px]">
                  <MessageSquare className="w-7 h-7 text-[#E0E2ED] dark:text-[#31353D] mb-2" />
                  <p className="text-xs font-semibold text-[#181C23] dark:text-[#E0E2ED]">No recent chats</p>
                  <p className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6] mt-1">Start a tool session to see it here.</p>
                </div>
              ) : (
                recentChats.map((chat) => {
                  const toolMeta = allToolsList.find(t => t.id === chat.toolId);
                  const IconComponent = toolMeta ? toolMeta.icon : MessageSquare;
                  
                  return (
                    <div 
                      key={chat.id}
                      onMouseDown={() => startPress(chat)}
                      onMouseUp={(e) => endPress(chat, e)}
                      onMouseLeave={() => {
                        if (pressTimer) {
                          clearTimeout(pressTimer);
                          setPressTimer(null);
                        }
                      }}
                      onTouchStart={() => startPress(chat)}
                      onTouchEnd={(e) => endPress(chat, e)}
                      onClick={() => handleClickChat(chat)}
                      className="flex items-center justify-between px-5 py-3.5 hover:bg-[#F4F5F7] dark:hover:bg-[#262A32] transition-colors cursor-pointer group select-none"
                    >
                      <div className="flex items-center gap-3">
                        <IconComponent className="w-4 h-4 text-[#0A84FF]" />
                        <span className="text-xs font-medium text-[#181C23] dark:text-[#E0E2ED]">
                          {chat.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#5B5E67] dark:text-[#8B91A0] font-medium">
                          {chat.time || formatChatTime(chat.updatedAt)}
                        </span>
                        <ChevronRight className="w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] group-hover:text-[#181C23] dark:group-hover:text-white transition-colors" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}

      </div>

      {/* Floating Toast Area */}
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-2" id="features-toasts">
        {toasts.map((t) => (
          <div 
            key={t.id} 
            className="px-4 py-2.5 rounded-full bg-[#141519] text-xs text-white flex items-center gap-2.5 shadow-xl"
          >
            <div className="w-2 h-2 rounded-full bg-[#349BFF]" />
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {/* CONVERSATION OPTIONS BOTTOM SHEET */}
      <AnimatePresence>
        {isConvMenuOpen && selectedConvForMenu && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsConvMenuOpen(false)}
              className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs z-50"
            />
            
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed bottom-0 left-0 right-0 bg-white dark:bg-[#181C23] border-t border-[#E0E2ED] dark:border-[#31353D] rounded-t-[28px] z-50 shadow-[0_-8px_40px_rgba(15,23,42,0.12)] max-h-[90vh] overflow-y-auto pb-safe flex flex-col items-center"
            >
              <div className="w-12 h-1 bg-[#E0E2ED] dark:bg-[#31353D] rounded-full my-3.5" />
              
              <div className="w-full max-w-md px-6 pb-8 text-left select-none">
                <div className="flex flex-col gap-1.5 mb-5 border-b border-[#E0E2ED] dark:border-[#31353D] pb-4">
                  <span className="text-[10px] font-bold text-[#5B5E67] dark:text-[#8B91A0] uppercase tracking-widest">
                    Conversation Options
                  </span>
                  <p className="text-xs text-[#181C23] dark:text-[#E0E2ED] truncate font-semibold max-w-sm">
                    {selectedConvForMenu.title}
                  </p>
                </div>
                
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => {
                      setRenameTitle(selectedConvForMenu.title);
                      setIsRenameOpen(true);
                      setIsConvMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-semibold text-[#181C23] dark:text-[#E0E2ED] bg-[#F4F5F7] dark:bg-[#1C2027] hover:bg-[#E6F1FF] dark:hover:bg-[#262A32] active:scale-[0.98] transition-all cursor-pointer text-left border border-[#E0E2ED] dark:border-[#31353D]"
                  >
                    <span>Rename Chat</span>
                  </button>
                  
                  <button
                    onClick={() => {
                      setConvToDeleteId(selectedConvForMenu.id);
                      setIsDeleteConfirmOpen(true);
                      setIsConvMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/60 active:scale-[0.98] transition-all cursor-pointer text-left border border-rose-100 dark:border-rose-800/50"
                  >
                    <span>Delete Chat</span>
                  </button>
                </div>
                
                <button
                  onClick={() => setIsConvMenuOpen(false)}
                  className="w-full mt-4 flex items-center justify-center py-3 rounded-xl text-xs font-bold text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white bg-transparent hover:bg-[#F4F5F7] dark:hover:bg-[#262A32] transition-all cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* RENAME CHAT DIALOG MODAL */}
      <AnimatePresence>
        {isRenameOpen && (
          <div className="fixed inset-0 bg-[#10131B]/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 cursor-pointer" onClick={() => setIsRenameOpen(false)} />

            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="relative bg-white dark:bg-[#181C23] border border-[#E0E2ED] dark:border-[#31353D] rounded-[24px] w-full max-w-md shadow-[0_24px_60px_rgba(15,23,42,0.16)] overflow-hidden flex flex-col z-10"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#E0E2ED] dark:border-[#31353D]">
                <span className="text-[#181C23] dark:text-[#E0E2ED] font-semibold text-sm">Rename Conversation</span>
                <button 
                  onClick={() => setIsRenameOpen(false)}
                  className="p-1.5 rounded-full text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white hover:bg-[#F4F5F7] dark:hover:bg-[#262A32] transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <div className="p-5 flex-1">
                <p className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6] mb-2 font-medium">
                  Enter a new title for this conversation:
                </p>
                <input
                  type="text"
                  value={renameTitle}
                  onChange={(e) => setRenameTitle(e.target.value)}
                  className="w-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl px-4 py-3 text-xs text-[#181C23] dark:text-[#E0E2ED] focus:outline-none focus:border-[#0A84FF] font-sans"
                  placeholder="Conversation Title"
                  autoFocus
                />
              </div>
              
              <div className="px-5 py-4 border-t border-[#E0E2ED] dark:border-[#31353D] flex justify-end gap-2.5">
                <button
                  onClick={() => setIsRenameOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-[#5B5E67] dark:text-[#C0C6D6] bg-[#F4F5F7] dark:bg-[#262A32] hover:bg-[#EBEDF8] dark:hover:bg-[#31353D] transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRenameSave}
                  className="px-5 py-2 rounded-full text-xs font-semibold bg-[#141416] dark:bg-[#0A84FF] text-white hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  Rename
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION DIALOG MODAL */}
      <AnimatePresence>
        {isDeleteConfirmOpen && (
          <div className="fixed inset-0 bg-[#10131B]/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 cursor-pointer" onClick={() => setIsDeleteConfirmOpen(false)} />

            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="relative bg-white dark:bg-[#181C23] border border-rose-200 dark:border-rose-800/60 rounded-[24px] w-full max-w-sm shadow-[0_24px_60px_rgba(15,23,42,0.16)] overflow-hidden flex flex-col z-10"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#E0E2ED] dark:border-[#31353D]">
                <span className="text-[#181C23] dark:text-[#E0E2ED] font-semibold text-sm">Delete Conversation?</span>
                <button 
                  onClick={() => setIsDeleteConfirmOpen(false)}
                  className="p-1.5 rounded-full text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white hover:bg-[#F4F5F7] dark:hover:bg-[#262A32] transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <div className="p-5 flex-1">
                <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6] leading-relaxed">
                  Are you sure you want to permanently delete this conversation from your history? This action is irreversible.
                </p>
              </div>
              
              <div className="px-5 py-4 border-t border-[#E0E2ED] dark:border-[#31353D] flex justify-end gap-2.5">
                <button
                  onClick={() => setIsDeleteConfirmOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-[#5B5E67] dark:text-[#C0C6D6] bg-[#F4F5F7] dark:bg-[#262A32] hover:bg-[#EBEDF8] dark:hover:bg-[#31353D] transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (convToDeleteId) {
                      handleDeleteConversation(convToDeleteId);
                    }
                    setIsDeleteConfirmOpen(false);
                    setConvToDeleteId(null);
                  }}
                  className="px-5 py-2 rounded-full text-xs font-semibold bg-rose-600 hover:bg-rose-500 active:scale-95 text-white transition-all cursor-pointer"
                >
                  Yes, delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

