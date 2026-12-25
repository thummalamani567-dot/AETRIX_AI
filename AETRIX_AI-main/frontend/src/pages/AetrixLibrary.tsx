import React, { useState, useEffect } from "react";
import { ArrowLeft, BookOpen, Search, Copy, Check, Star, Heart, Plus, Trash2, Upload, X, FileText, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import AetrixLogo from "../components/AetrixLogo";
import BottomNav from "../components/BottomNav";

interface LibraryItem {
  id: string;
  title: string;
  category: string;
  prompt: string;
  likes: number;
  starred: boolean;
  fileName?: string;
}

interface AetrixLibraryProps {
  onBack: () => void;
  onNavigate?: (path: string) => void;
  addToast: (message: string, type?: "success" | "error" | "info") => void;
}

export default function AetrixLibrary({ onBack, onNavigate, addToast }: AetrixLibraryProps) {
  const [items, setItems] = useState<LibraryItem[]>(() => {
    const userEmail = localStorage.getItem("aetrix_user_email") || "guest@aetrix.ai";
    const stored = localStorage.getItem(`aetrix_library_${userEmail}`);
    return stored ? JSON.parse(stored) : [];
  });

  useEffect(() => {
    const userEmail = localStorage.getItem("aetrix_user_email") || "guest@aetrix.ai";
    localStorage.setItem(`aetrix_library_${userEmail}`, JSON.stringify(items));
  }, [items]);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("Writing");
  const [newPrompt, setNewPrompt] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const categories = ["All", "Writing", "Coding", "Business", "Files"];

  const filtered = items.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(search.toLowerCase()) || 
                          item.prompt.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleCopyPrompt = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    addToast("Prompt snippet copied to secure clipboard.", "success");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleToggleStar = (id: string) => {
    setItems(items.map(i => i.id === id ? { ...i, starred: !i.starred } : i));
  };

  const handleLikeItem = (id: string) => {
    setItems(items.map(i => i.id === id ? { ...i, likes: i.likes + 1 } : i));
    addToast("Neural index template upvoted.", "success");
  };

  const handleDeleteItem = (id: string) => {
    setItems(items.filter(i => i.id !== id));
    addToast("Library item removed safely.", "info");
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const processFile = (file: File) => {
    setUploadedFileName(file.name);
    setNewTitle(file.name);
    setNewCategory("Files");

    const isTextLike =
      file.type.startsWith("text/") ||
      /\.(txt|md|csv|json|xml|js|ts|tsx|jsx|py|html|css|sql|yaml|yml|log)$/i.test(file.name);

    if (isTextLike) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setNewPrompt(event.target.result as string);
        } else {
          setNewPrompt(`Uploaded file payload: ${file.name} (${Math.round(file.size / 1024)} KB)`);
        }
      };
      reader.readAsText(file);
    } else {
      const kb = Math.max(1, Math.round(file.size / 1024));
      setNewPrompt(`Uploaded file: ${file.name}\nType: ${file.type || "Binary"}\nSize: ${kb} KB\nSaved on: ${new Date().toLocaleDateString()}`);
    }
    addToast(`File metadata loaded: ${file.name}`, "info");
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newPrompt.trim()) {
      addToast("Please provide both title and content/prompt.", "error");
      return;
    }

    const newItem: LibraryItem = {
      id: "lib-" + Date.now(),
      title: newTitle,
      category: newCategory,
      prompt: newPrompt,
      likes: 0,
      starred: false,
      fileName: uploadedFileName || undefined
    };

    setItems([newItem, ...items]);
    setNewTitle("");
    setNewPrompt("");
    setUploadedFileName("");
    setNewCategory("Writing");
    setShowAddModal(false);
    addToast("Neural library document saved successfully.", "success");
  };

  return (
    <div className="absolute inset-0 w-full h-[100dvh] max-h-[100dvh] dot-sky-bg-soft text-[#0F172A] font-sans flex flex-col overflow-y-auto select-none z-30" id="aetrix-library-screen">
      {/* Immersive space flourishes */}
      <div className="absolute top-0 inset-x-0 h-[400px] bg-gradient-to-b from-[#0a0d18] to-transparent opacity-70 pointer-events-none" />
      <div className="absolute w-[350px] h-[350px] rounded-full bg-[#007FFF]/8 blur-3xl -top-20 -right-20 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.012)_1px,transparent_1px)] bg-[size:28px_28px] pointer-events-none" />

      {/* Top sticky Navbar */}
      <header className="h-[64px] shrink-0 border-b border-white/25 flex items-center justify-between px-5 relative z-40 bg-[#007FFF]/80 backdrop-blur-xl sticky top-0 text-white">
        <button 
          onClick={onBack}
          className="p-2 text-[#334155] hover:text-white hover:bg-[#F2F6FB] rounded-xl transition-all cursor-pointer flex items-center justify-center"
          id="library-back-btn"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-bold tracking-[0.2em] text-sm text-white absolute left-1/2 transform -translate-x-1/2">
          AETRIX <span className="text-[#007FFF]">AI</span>
        </span>
        <button 
          onClick={() => setShowAddModal(true)}
          className="p-2 text-white hover:bg-white/15 rounded-full transition-all cursor-pointer flex items-center justify-center animate-pulse"
        >
          <Plus className="w-5 h-5" />
        </button>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-lg mx-auto w-full px-5 py-8 relative z-20 space-y-6 pb-24">
        
        {/* Header Title */}
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">Neural Library</h1>
          <p className="text-[#475569] text-xs">Curated prompt sequences, scripts, and layout nodes</p>
          <div className="w-24 h-[1.5px] bg-gradient-to-r from-transparent via-[#00BFFF] to-transparent mx-auto mt-2 opacity-60" />
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input 
            type="text" 
            placeholder="Search templates in neural catalog..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white/95 border border-slate-900/[0.07] shadow-[0_10px_28px_rgba(15,23,42,0.06)] rounded-xl py-3 pl-10 pr-4 text-sm text-[#0F172A] placeholder-slate-400 outline-none focus:border-[#007FFF]/50 transition-all select-text"
          />
        </div>

        {/* Category selector row */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 select-none">
          {categories.map((cat) => {
            const isSel = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all cursor-pointer shrink-0 border ${
                  isSel 
                    ? "bg-[#007FFF] text-white border-[#007FFF] shadow-[0_0_12px_rgba(0,191,255,0.25)]" 
                    : "bg-[#F2F6FB] border-slate-900/[0.08] text-[#475569] hover:text-white"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Cards list */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.length === 0 ? (
            <div className="text-center py-12 flex flex-col items-center justify-center space-y-6" id="library-empty-state">
              <div className="scale-75 opacity-90">
                <AetrixLogo />
              </div>
              <div className="space-y-1 px-4">
                <p className="text-lg font-bold text-[#1E293B]">Library is Empty</p>
                <p className="text-xs text-[#64748B] max-w-xs mx-auto">Your saved files and AI documents will appear here.</p>
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-900/[0.08] rounded-2xl p-6">
              <BookOpen className="w-12 h-12 text-[#94A3B8] mx-auto mb-3 animate-pulse" />
              <p className="text-sm font-semibold text-[#334155]">No matching documents found</p>
              <p className="text-xs text-[#64748B] mt-1">Try refining your search terms or changing filters.</p>
            </div>
          ) : (
            filtered.map((item) => (
              <div 
                key={item.id}
                className="bg-white/95 border border-slate-900/[0.07] shadow-[0_10px_28px_rgba(15,23,42,0.06)] rounded-2xl p-5 hover:border-[#007FFF]/30 transition-all shadow-xl space-y-4 relative overflow-hidden group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[#007FFF] bg-[#007FFF]/10 border border-[#007FFF]/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                    {item.category}
                  </span>
                  <div className="flex items-center gap-1 relative z-10">
                    <button 
                      onClick={() => handleToggleStar(item.id)}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-yellow-400 hover:bg-[#F2F6FB] transition-all cursor-pointer"
                    >
                      <Star className={`w-3.5 h-3.5 ${item.starred ? "text-yellow-400 fill-yellow-400" : ""}`} />
                    </button>
                    <button 
                      onClick={() => handleLikeItem(item.id)}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-pink-400 hover:bg-[#F2F6FB] transition-all cursor-pointer flex items-center gap-1 text-[10px]"
                    >
                      <Heart className="w-3.5 h-3.5" />
                      <span>{item.likes}</span>
                    </button>
                    <button 
                      onClick={() => handleDeleteItem(item.id)}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-red-400 hover:bg-[#F2F6FB] transition-all cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#0F172A] tracking-wide group-hover:text-[#007FFF] transition-colors flex items-center gap-2">
                    {item.category === "Files" && <FileText className="w-3.5 h-3.5 text-[#475569]" />}
                    <span>{item.title}</span>
                  </h3>
                  <div className="bg-[#F3F6FA] border border-slate-900/[0.06] rounded-xl p-3.5 text-xs text-[#475569] leading-relaxed font-mono relative">
                    <p className="line-clamp-3 select-text whitespace-pre-wrap">{item.prompt}</p>
                    
                    <button 
                      onClick={() => handleCopyPrompt(item.id, item.prompt)}
                      className="absolute bottom-2.5 right-2.5 p-1.5 rounded-lg bg-[#F2F6FB] hover:bg-[#007FFF] hover:text-black text-[#475569] border border-slate-900/[0.08] hover:border-transparent transition-all cursor-pointer"
                      title="Copy content"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

      </main>

      {/* Bottom Navigation Bar */}
      <div className="sticky bottom-0 z-30 mt-auto">
        <BottomNav
          active="cloud"
          onNavigate={(path) => {
            if (onNavigate) onNavigate(path);
            else if (path === "/chat") onBack();
          }}
        />
      </div>

      {/* SAVE DOCUMENT / FILE UPLOAD MODAL */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-slate-900/35 backdrop-blur-sm"
            />

            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-sm bg-white border border-slate-900/10 rounded-[24px] p-6 shadow-2xl z-10 space-y-4"
            >
              <h3 className="text-lg font-bold text-[#0F172A] flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#007FFF]" />
                  <span>Save to Library</span>
                </span>
                <button 
                  onClick={() => setShowAddModal(false)}
                  className="p-1 rounded-lg text-[#475569] hover:text-white hover:bg-[#F2F6FB]"
                >
                  <X className="w-4 h-4" />
                </button>
              </h3>

              <form onSubmit={handleSaveItem} className="space-y-3.5">
                {/* Drag and Drop Box */}
                <div 
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById("file-uploader")?.click()}
                  className={`border border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
                    isDragging ? "border-[#007FFF] bg-[#007FFF]/10" : "border-slate-900/15 bg-[#F2F6FB] hover:border-white/30"
                  }`}
                >
                  <input 
                    type="file" 
                    id="file-uploader" 
                    className="hidden" 
                    onChange={handleFileSelect} 
                  />
                  <Upload className="w-6 h-6 text-[#475569] mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-[#334155]">Drag & drop files here, or click</p>
                  <p className="text-[10px] text-[#64748B] mt-0.5">Supports images, logs, text documents</p>
                  {uploadedFileName && (
                    <div className="mt-2 text-[11px] text-[#007FFF] font-mono truncate px-2 bg-[#007FFF]/10 py-1 rounded-md">
                      Selected: {uploadedFileName}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest pl-1">Title / Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Enter document title..."
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl px-4 py-2.5 outline-none focus:border-[#007FFF]/50 text-sm text-[#0F172A] select-text"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest pl-1">Category</label>
                  <select 
                    value={newCategory} 
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full bg-white border border-slate-900/10 rounded-xl px-4 py-2.5 outline-none focus:border-[#007FFF]/50 text-sm text-[#0F172A] cursor-pointer"
                  >
                    <option value="Writing">Writing</option>
                    <option value="Coding">Coding</option>
                    <option value="Business">Business</option>
                    <option value="Files">Files</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest pl-1">Content / Body / Prompt</label>
                  <textarea 
                    required
                    placeholder="Enter details, prompts, or body text..."
                    value={newPrompt}
                    onChange={(e) => setNewPrompt(e.target.value)}
                    rows={4}
                    className="w-full bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl px-4 py-2.5 outline-none focus:border-[#007FFF]/50 text-sm text-[#0F172A] resize-none select-text"
                  />
                </div>

                <div className="flex gap-3 pt-1">
                  <button 
                    type="button" 
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-900/[0.08] text-xs font-semibold text-[#334155] hover:bg-[#F2F6FB] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#007FFF] to-[#2698FF] text-xs font-semibold text-white hover:opacity-95 shadow-md cursor-pointer"
                  >
                    Save Node
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
