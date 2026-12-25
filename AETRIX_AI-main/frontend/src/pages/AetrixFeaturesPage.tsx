import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ArrowLeft, Search, MessageSquare, Languages, FileText, 
  Code2, FileUser, FileSpreadsheet, Terminal, GraduationCap, 
  ChevronRight, Sparkles, X
} from "lucide-react";
import PremiumSpaceBackground from "../components/PremiumSpaceBackground";
import BottomNav from "../components/BottomNav";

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
  onNavigate?: (path: string) => void;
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

export default function AetrixFeaturesPage({ onBack, onNavigate, onSelectTool, userName = "Aetrix User" }: AetrixFeaturesPageProps) {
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
    const id = Date.now().toString() + "-" + Math.floor(Math.random() * 10000);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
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
      btnBorder: "border-[#007FFF]/40 text-[#007FFF] hover:text-white hover:bg-[#007FFF]/60 hover:border-[#007FFF] hover:shadow-[0_0_15px_rgba(0,191,255,0.5)]"
    }
  ];


  const filteredAll = allToolsList.filter(t => 
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    t.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full h-[100dvh] max-h-[100dvh] bg-white text-[#0F172A] font-sans selection:bg-[#007FFF] selection:text-white overflow-hidden flex flex-col relative" id="aetrix-features-page">
      {/* Luminous sky-blue → crisp white backdrop */}
      <PremiumSpaceBackground />

      <div className="flex-1 overflow-x-hidden overflow-y-auto relative z-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 md:px-8 py-6 pb-12">
        
        {/* Header Bar */}
        <header className="flex items-center justify-between mb-6" id="features-header">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{
                background: "radial-gradient(circle at 30% 28%, #FFFFFF 0%, #D9EAFE 70%)",
                boxShadow: "0 4px 16px rgba(0,70,160,0.18)",
              }}
            >
              <div className="w-2.5 h-2.5 rounded-full bg-[#007FFF]" />
            </div>
            <span className="font-bold tracking-[0.2em] text-sm text-[#0F172A]">AETRIX <span className="text-white/85">AI</span></span>
          </div>

          {/* Back Button */}
          <button 
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/25 flex items-center justify-center text-white transition-all cursor-pointer"
            title="Back to Chat"
            id="features-back-btn"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </header>

        {/* Hello Banner */}
        <div className="mb-6" id="hello-banner">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white flex items-center gap-2 font-display">
            Hello, {userName} <span className="inline-block origin-bottom">👋</span>
          </h1>
          <p className="text-white/85 text-sm mt-1">Explore your AI tools & recent sessions</p>
        </div>

        {/* Search Input Box */}
        <div className="relative mb-8" id="search-container">
          <Search className="w-4.5 h-4.5 text-slate-400 absolute left-4.5 top-3.5" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tools..." 
            className="w-full h-12 bg-white/95 backdrop-blur-xl border border-slate-900/[0.06] rounded-full pl-12 pr-4 text-sm text-[#0F172A] placeholder-slate-400 outline-none focus:ring-4 focus:ring-white/40 shadow-[0_10px_28px_rgba(15,23,42,0.08)] transition-all"
            id="search-input"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery("")}
              className="absolute right-4 top-3.5 text-xs text-slate-500 hover:text-[#0F172A] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {/* AI Features Premium 3-Column Grid */}
        <section className="mb-12" id="all-tools-section">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-white/90 mb-5 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-white" />
            <span>AI Features</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5 md:gap-6" id="tools-grid-3cols">
            {filteredAll.map((tool) => {
              const Icon = tool.icon;
              const isActive = activeCardId === tool.id;
              return (
                <div key={`tool-wrapper-${tool.id}`} className="relative w-full h-full flex flex-col">
                  <motion.div
                    onClick={() => handleCardClick(tool.id)}
                    animate={isActive ? { y: -4 } : { y: 0 }}
                    whileHover={activeCardId ? {} : { y: -3 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className={`group relative flex-1 rounded-[26px] bg-white/92 backdrop-blur-xl border p-4 sm:p-6 flex flex-col items-center justify-between text-center cursor-pointer select-none overflow-hidden shadow-[0_10px_28px_rgba(15,23,42,0.06)] hover:shadow-[0_16px_38px_rgba(0,127,255,0.12)] transition-all z-10 ${
                      isActive ? "border-[#007FFF]" : "border-slate-900/[0.06] hover:border-[#007FFF]/35"
                    }`}
                  >
                    <div className="flex flex-col items-center w-full z-20">
                      <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center mb-3 sm:mb-4 ${tool.color} transition-transform duration-300 group-hover:scale-105`}>
                        <Icon className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                      </div>

                      <h3 className="text-xs sm:text-sm md:text-base font-bold text-[#0F172A] mb-1 group-hover:text-[#007FFF] transition-colors leading-tight">
                        {tool.name}
                      </h3>

                      <p className="text-[#64748B] text-[10px] sm:text-xs leading-relaxed line-clamp-2 px-1 mb-4">
                        {tool.desc}
                      </p>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCardClick(tool.id);
                      }}
                      className="w-full py-2 px-3 rounded-full text-[11px] font-semibold bg-[#F2F6FB] text-[#0F172A] hover:bg-[#007FFF] hover:text-white transition-all duration-200 cursor-pointer flex items-center justify-center z-20"
                    >
                      Open
                    </button>
                  </motion.div>
                </div>
              );
            })}
            {filteredAll.length === 0 && (
              <div className="col-span-full py-10 text-center text-[#64748B] text-sm">
                No tools found matching your search.
              </div>
            )}
          </div>
        </section>

        {/* Recent Chats Section */}
        {!searchQuery && (
          <section id="recent-chats-section">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#64748B] mb-4">
              Recent Chats
            </h2>
            <div className="rounded-[24px] border border-slate-900/[0.07] bg-white shadow-[0_8px_28px_rgba(15,23,42,0.05)] overflow-hidden divide-y divide-slate-900/[0.05]">
              {recentChats.length === 0 ? (
                <div className="p-8 text-center flex flex-col items-center justify-center min-h-[140px]">
                  <MessageSquare className="w-7 h-7 text-slate-300 mb-2" />
                  <p className="text-xs font-semibold text-[#334155]">No recent chats</p>
                  <p className="text-[11px] text-[#64748B] mt-1">Start a new conversation to create your history.</p>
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
                      className="flex items-center justify-between px-5 py-3.5 hover:bg-[#F5F9FF] transition-colors cursor-pointer group select-none"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <IconComponent className="w-4 h-4 text-[#007FFF] shrink-0" />
                        <span className="text-xs font-medium text-[#1E293B] group-hover:text-[#0F172A] truncate">
                          {chat.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] text-[#64748B] font-medium">
                          {chat.time || formatChatTime(chat.updatedAt)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedConvForMenu(chat);
                            setIsConvMenuOpen(true);
                          }}
                          className="p-1 rounded-full text-slate-400 hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Conversation options"
                        >
                          <span className="text-sm font-bold leading-none block">⋮</span>
                        </button>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#007FFF] transition-colors" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}

      </div>
      </div>

      {/* Minimal 3-icon Bottom Navigation Bar */}
      <BottomNav
        active="apps"
        onNavigate={(path) => {
          if (onNavigate) onNavigate(path);
          else if (path === "/chat") onBack();
        }}
      />

      {/* Floating Toast Area */}
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-2" id="features-toasts">
        {toasts.map((t) => (
          <div 
            key={t.id} 
            className="px-4 py-2.5 rounded-xl border border-[#007FFF]/30 bg-white/95 backdrop-blur-md text-xs text-[#1E293B] flex items-center gap-2.5 shadow-xl animate-slide-in"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-[#007FFF] shadow-[0_0_8px_#00BFFF]" />
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {/* ---------------------------------------------------- */}
      {/* CONVERSATION OPTIONS BOTTOM SHEET */}
      {/* ---------------------------------------------------- */}
      <AnimatePresence>
        {isConvMenuOpen && selectedConvForMenu && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsConvMenuOpen(false)}
              className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-50"
            />
            
            {/* Bottom Sheet wrapper */}
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed bottom-0 left-0 right-0 bg-white/98 border-t border-slate-900/10 rounded-t-[24px] z-50 shadow-[0_-8px_40px_rgba(0,0,0,0.8)] max-h-[90vh] overflow-y-auto pb-safe flex flex-col items-center"
            >
              {/* Handle bar */}
              <div className="w-12 h-1 bg-white/20 rounded-full my-3.5" />
              
              <div className="w-full max-w-md px-6 pb-8 text-left select-none">
                <div className="flex flex-col gap-1.5 mb-5 border-b border-slate-900/[0.06] pb-4">
                  <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest">
                    Conversation Options
                  </span>
                  <p className="text-xs text-[#0F172A] truncate font-semibold max-w-sm">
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
                    className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-semibold text-[#1E293B] hover:text-white bg-[#F2F6FB] hover:bg-slate-200/70 active:scale-[0.98] transition-all cursor-pointer text-left"
                  >
                    <span className="text-base shrink-0">📝</span>
                    <span>✏️ Rename Chat</span>
                  </button>
                  
                  <button
                    onClick={() => {
                      setConvToDeleteId(selectedConvForMenu.id);
                      setIsDeleteConfirmOpen(true);
                      setIsConvMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-semibold text-red-400 hover:text-red-300 bg-rose-50 hover:bg-rose-100 active:scale-[0.98] transition-all cursor-pointer text-left"
                  >
                    <span className="text-base shrink-0">🗑️</span>
                    <span>🗑️ Delete Chat</span>
                  </button>
                </div>
                
                <button
                  onClick={() => setIsConvMenuOpen(false)}
                  className="w-full mt-4 flex items-center justify-center py-3 rounded-xl text-xs font-bold text-[#64748B] hover:text-white bg-transparent hover:bg-[#F2F6FB] active:scale-[0.98] transition-all cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ---------------------------------------------------- */}
      {/* RENAME CHAT DIALOG MODAL */}
      {/* ---------------------------------------------------- */}
      <AnimatePresence>
        {isRenameOpen && (
          <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 cursor-pointer" onClick={() => setIsRenameOpen(false)} />

            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="relative bg-white border border-slate-900/10 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col z-10"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-900/[0.08] bg-[#F2F6FB]">
                <div className="flex items-center gap-2 text-[#0F172A] font-semibold text-sm">
                  <span className="text-base">✏️</span>
                  <span>Rename Conversation</span>
                </div>
                <button 
                  onClick={() => setIsRenameOpen(false)}
                  className="p-1 rounded-md text-[#475569] hover:text-white hover:bg-[#F2F6FB] transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <div className="p-5 flex-1">
                <p className="text-[11px] text-[#64748B] mb-2 font-medium">
                  Enter a new descriptive title for this conversation:
                </p>
                <input
                  type="text"
                  value={renameTitle}
                  onChange={(e) => setRenameTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRenameSave();
                  }}
                  className="w-full bg-[#F3F6FA] border border-slate-900/[0.08] rounded-xl px-4 py-3 text-xs text-[#1E293B] focus:outline-none focus:border-[#007FFF]/40 font-sans"
                  placeholder="Conversation Title"
                  autoFocus
                />
              </div>
              
              <div className="px-5 py-4 border-t border-slate-900/[0.08] bg-[#F2F6FB] flex justify-end gap-3">
                <button
                  onClick={() => setIsRenameOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#475569] hover:text-white bg-[#F2F6FB] hover:bg-slate-200/70 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRenameSave}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#1E3A8A] to-[#2563EB] text-white hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                >
                  Rename
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ---------------------------------------------------- */}
      {/* DELETE CONFIRMATION DIALOG MODAL */}
      {/* ---------------------------------------------------- */}
      <AnimatePresence>
        {isDeleteConfirmOpen && (
          <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 cursor-pointer" onClick={() => setIsDeleteConfirmOpen(false)} />

            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="relative bg-white border border-rose-200 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden flex flex-col z-10"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-900/[0.08] bg-[#F2F6FB]">
                <div className="flex items-center gap-2 text-[#0F172A] font-semibold text-sm">
                  <span className="text-base">🗑️</span>
                  <span>Delete Conversation?</span>
                </div>
                <button 
                  onClick={() => setIsDeleteConfirmOpen(false)}
                  className="p-1 rounded-md text-[#475569] hover:text-white hover:bg-[#F2F6FB] transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <div className="p-5 flex-1">
                <p className="text-xs text-[#334155] leading-relaxed">
                  Are you sure you want to permanently delete this conversation from your history? This action is irreversible.
                </p>
              </div>
              
              <div className="px-5 py-4 border-t border-slate-900/[0.08] bg-[#F2F6FB] flex justify-end gap-3">
                <button
                  onClick={() => setIsDeleteConfirmOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#475569] hover:text-white bg-[#F2F6FB] hover:bg-slate-200/70 transition-all cursor-pointer"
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
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-500 active:scale-95 text-white transition-all cursor-pointer"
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

