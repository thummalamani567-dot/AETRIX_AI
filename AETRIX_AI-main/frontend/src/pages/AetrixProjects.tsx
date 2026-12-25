import React, { useState, useEffect } from "react";
import { ArrowLeft, Folder, Plus, Calendar, Star, Trash2, Search, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import AetrixLogo from "../components/AetrixLogo";
import BottomNav from "../components/BottomNav";

interface Project {
  id: string;
  name: string;
  desc: string;
  category: string;
  updatedAt: string;
  starred: boolean;
}

interface AetrixProjectsProps {
  onBack: () => void;
  onNavigate?: (path: string) => void;
  addToast: (message: string, type?: "success" | "error" | "info") => void;
}

export default function AetrixProjects({ onBack, onNavigate, addToast }: AetrixProjectsProps) {
  const [projects, setProjects] = useState<Project[]>(() => {
    const userEmail = localStorage.getItem("aetrix_user_email") || "guest@aetrix.ai";
    const stored = localStorage.getItem(`aetrix_projects_${userEmail}`);
    return stored ? JSON.parse(stored) : [];
  });

  useEffect(() => {
    const userEmail = localStorage.getItem("aetrix_user_email") || "guest@aetrix.ai";
    localStorage.setItem(`aetrix_projects_${userEmail}`, JSON.stringify(projects));
  }, [projects]);

  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCat, setNewCat] = useState("AI Development");

  const filtered = projects.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.desc.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const newProj: Project = {
      id: "p-" + Date.now(),
      name: newName,
      desc: newDesc || "No details specified.",
      category: newCat,
      updatedAt: new Date().toISOString().split('T')[0],
      starred: false
    };

    setProjects([newProj, ...projects]);
    setNewName("");
    setNewDesc("");
    setShowAddModal(false);
    addToast("New Neural Project node initialized.", "success");
  };

  const handleDeleteProject = (id: string) => {
    setProjects(projects.filter(p => p.id !== id));
    addToast("Project node disengaged safely.", "info");
  };

  const handleToggleStar = (id: string) => {
    setProjects(projects.map(p => p.id === id ? { ...p, starred: !p.starred } : p));
  };

  return (
    <div className="absolute inset-0 w-full h-[100dvh] max-h-[100dvh] dot-sky-bg-soft text-[#0F172A] font-sans flex flex-col overflow-y-auto select-none z-30" id="aetrix-projects-screen">
      {/* Visual background flourishes */}
      <div className="absolute top-0 inset-x-0 h-[380px] bg-gradient-to-b from-[#0b0f19] to-transparent opacity-70 pointer-events-none" />
      <div className="absolute w-[350px] h-[350px] rounded-full bg-[#007FFF]/10 blur-3xl -top-10 -left-10 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />

      {/* Top sticky Navbar */}
      <header className="h-[64px] shrink-0 border-b border-white/25 flex items-center justify-between px-5 relative z-40 bg-[#007FFF]/80 backdrop-blur-xl sticky top-0 text-white">
        <button 
          onClick={onBack}
          className="p-2 text-[#334155] hover:text-white hover:bg-[#F2F6FB] rounded-xl transition-all cursor-pointer flex items-center justify-center"
          id="projects-back-btn"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-bold tracking-[0.2em] text-sm text-white absolute left-1/2 transform -translate-x-1/2">
          AETRIX <span className="text-[#007FFF]">AI</span>
        </span>
        <button 
          onClick={() => setShowAddModal(true)}
          className="p-2 text-white hover:bg-white/15 rounded-full transition-all cursor-pointer flex items-center justify-center"
        >
          <Plus className="w-5 h-5" />
        </button>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-lg mx-auto w-full px-5 py-8 relative z-20 space-y-6 pb-24">
        
        {/* Header Title */}
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">Project Workspaces</h1>
          <p className="text-[#475569] text-xs">Sandbox shards and training directory modules</p>
          <div className="w-24 h-[1.5px] bg-gradient-to-r from-transparent via-[#00BFFF] to-transparent mx-auto mt-2 opacity-60" />
        </div>

        {/* Search tool bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input 
            type="text" 
            placeholder="Search workspaces by node name..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white/95 border border-slate-900/[0.07] shadow-[0_10px_28px_rgba(15,23,42,0.06)] rounded-xl py-3 pl-10 pr-4 text-sm text-[#0F172A] placeholder-slate-400 outline-none focus:border-[#007FFF]/50 transition-all select-text"
          />
        </div>

        {/* Project cards listing */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.length === 0 ? (
            <div className="text-center py-12 flex flex-col items-center justify-center space-y-6" id="projects-empty-state">
              <div className="scale-75 opacity-90">
                <AetrixLogo />
              </div>
              <div className="space-y-1">
                <p className="text-lg font-bold text-[#1E293B]">No Projects Yet</p>
                <p className="text-xs text-[#64748B]">Your created projects will appear here.</p>
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-900/[0.08] rounded-2xl p-6">
              <Folder className="w-12 h-12 text-[#94A3B8] mx-auto mb-3 animate-pulse" />
              <p className="text-sm font-semibold text-[#334155]">No matching projects found</p>
              <p className="text-xs text-[#64748B] mt-1">Try refining your search terms.</p>
            </div>
          ) : (
            filtered.map((proj) => (
              <div 
                key={proj.id}
                className="bg-white/95 border border-slate-900/[0.07] shadow-[0_10px_28px_rgba(15,23,42,0.06)] rounded-2xl p-5 hover:border-[#007FFF]/30 transition-all shadow-lg relative group overflow-hidden"
              >
                {/* Visual side accent */}
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-[#007FFF] to-[#2698FF] opacity-40 group-hover:opacity-100 transition-opacity" />

                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-[#007FFF] bg-[#007FFF]/10 border border-[#007FFF]/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                        {proj.category}
                      </span>
                      <span className="flex items-center gap-1 text-[10px] text-[#64748B]">
                        <Calendar className="w-3 h-3" />
                        {proj.updatedAt}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-[#0F172A] tracking-wide group-hover:text-[#007FFF] transition-colors">
                      {proj.name}
                    </h3>
                    
                    <p className="text-xs text-[#475569] leading-relaxed font-sans">
                      {proj.desc}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 relative z-10">
                    <button 
                      onClick={() => handleToggleStar(proj.id)}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-yellow-400 hover:bg-[#F2F6FB] transition-all cursor-pointer"
                    >
                      <Star className={`w-4 h-4 ${proj.starred ? "text-yellow-400 fill-yellow-400" : ""}`} />
                    </button>
                    <button 
                      onClick={() => handleDeleteProject(proj.id)}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-red-400 hover:bg-[#F2F6FB] transition-all cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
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
          active="home"
          onNavigate={(path) => {
            if (onNavigate) onNavigate(path);
            else if (path === "/chat") onBack();
          }}
        />
      </div>

      {/* CREATE NEW PROJECT MODAL */}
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
              <h3 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#007FFF]" />
                <span>Initialize Project</span>
              </h3>
              <p className="text-xs text-[#475569] font-sans">Deploy an isolated neural sandbox directory to store specific memories and variables.</p>

              <form onSubmit={handleCreateProject} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest pl-1">Project Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Enter project node label..."
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl px-4 py-3 outline-none focus:border-[#007FFF]/50 text-sm text-[#0F172A] select-text"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest pl-1">Category</label>
                  <select 
                    value={newCat} 
                    onChange={(e) => setNewCat(e.target.value)}
                    className="w-full bg-white border border-slate-900/10 rounded-xl px-4 py-3 outline-none focus:border-[#007FFF]/50 text-sm text-[#0F172A] cursor-pointer"
                  >
                    <option value="AI Development">AI Development</option>
                    <option value="Data Engineering">Data Engineering</option>
                    <option value="Acoustics Node">Acoustics Node</option>
                    <option value="General Sandbox">General Sandbox</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest pl-1">Core Description</label>
                  <textarea 
                    placeholder="Describe project specifications..."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    rows={3}
                    className="w-full bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl px-4 py-3 outline-none focus:border-[#007FFF]/50 text-sm text-[#0F172A] resize-none select-text"
                  />
                </div>

                <div className="flex gap-3 pt-2">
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
                    Deploy Node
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
