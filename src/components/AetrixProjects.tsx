import React, { useState, useEffect } from "react";
import { ArrowLeft, Folder, Plus, Calendar, Star, Trash2, Search, FolderPlus } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import AetrixLogo from "./AetrixLogo";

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
  addToast: (message: string, type?: "success" | "error" | "info") => void;
}

export default function AetrixProjects({ onBack, addToast }: AetrixProjectsProps) {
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
    addToast("Project created.", "success");
  };

  const handleDeleteProject = (id: string) => {
    setProjects(projects.filter(p => p.id !== id));
    addToast("Project removed.", "info");
  };

  const handleToggleStar = (id: string) => {
    setProjects(projects.map(p => p.id === id ? { ...p, starred: !p.starred } : p));
  };

  return (
    <div className="absolute inset-0 w-full h-[100dvh] max-h-[100dvh] bg-white dark:bg-[#10131B] text-[#181C23] dark:text-[#E0E2ED] font-sans flex flex-col overflow-y-auto select-none z-30 transition-colors duration-200" id="aetrix-projects-screen">
      {/* Soft Sky-Blue Atmospheric Bloom */}
      <div className="fixed inset-x-0 top-0 h-[42vh] pointer-events-none aetrix-sky-soft opacity-90 z-0" />

      {/* Top sticky Navbar */}
      <header className="h-[60px] shrink-0 border-b border-[#E0E2ED]/80 dark:border-[#31353D]/80 flex items-center justify-between px-5 relative z-40 bg-white/85 dark:bg-[#10131B]/85 backdrop-blur-md sticky top-0">
        <button 
          onClick={onBack}
          className="p-2 text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white hover:bg-[#F4F5F7] dark:hover:bg-[#1C2027] rounded-full transition-all cursor-pointer flex items-center justify-center"
          id="projects-back-btn"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-bold tracking-tight text-sm text-[#181C23] dark:text-[#E0E2ED] absolute left-1/2 transform -translate-x-1/2 font-display">
          Aetrix <span className="text-[#0A84FF]">AI</span>
        </span>
        <button 
          onClick={() => setShowAddModal(true)}
          className="p-2 text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white hover:bg-[#F4F5F7] dark:hover:bg-[#1C2027] rounded-full transition-all cursor-pointer flex items-center justify-center"
        >
          <Plus className="w-5 h-5" />
        </button>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-lg mx-auto w-full px-5 py-8 relative z-20 space-y-6 pb-24">
        
        {/* Header Title */}
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#181C23] dark:text-[#E0E2ED] font-display">Projects</h1>
          <p className="text-[#5B5E67] dark:text-[#C0C6D6] text-xs">Organize your ideas, prompts, and notes</p>
        </div>

        {/* Search tool bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] absolute left-4 top-1/2 -translate-y-1/2" />
          <input 
            type="text" 
            placeholder="Search projects..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-full py-3 pl-11 pr-4 text-sm text-[#181C23] dark:text-[#E0E2ED] placeholder-[#5B5E67] dark:placeholder-[#8B91A0] outline-none focus:border-[#0A84FF] shadow-xs transition-all select-text"
          />
        </div>

        {/* Project cards listing */}
        <div className="grid grid-cols-1 gap-3.5">
          {projects.length === 0 ? (
            <div className="text-center py-12 flex flex-col items-center justify-center space-y-4" id="projects-empty-state">
              <div className="scale-90">
                <AetrixLogo />
              </div>
              <div className="space-y-1">
                <p className="text-lg font-bold text-[#181C23] dark:text-[#E0E2ED] font-display">No Projects Yet</p>
                <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6]">Tap + to create your first project workspace.</p>
              </div>
              <button
                onClick={() => setShowAddModal(true)}
                className="px-6 py-2.5 rounded-full bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 text-white text-xs font-semibold cursor-pointer shadow-sm"
              >
                New Project
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-[#E0E2ED] dark:border-[#31353D] bg-[#F4F5F7]/70 dark:bg-[#1C2027]/70 rounded-[24px] p-6">
              <Folder className="w-10 h-10 text-[#5B5E67]/50 dark:text-[#8B91A0]/50 mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">No matching projects found</p>
              <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6] mt-1">Try refining your search terms.</p>
            </div>
          ) : (
            filtered.map((proj) => (
              <div 
                key={proj.id}
                className="bg-white dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-[24px] p-5 hover:border-[#0A84FF]/60 transition-all shadow-[0_6px_24px_rgba(15,23,42,0.04)] relative group overflow-hidden"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-[#0A84FF] dark:text-[#AAC7FF] bg-[#E6F1FF] dark:bg-[#264778]/50 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                        {proj.category}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] text-[#5B5E67] dark:text-[#8B91A0]">
                        <Calendar className="w-3 h-3" />
                        {proj.updatedAt}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-[#181C23] dark:text-[#E0E2ED] tracking-tight">
                      {proj.name}
                    </h3>
                    
                    <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6] leading-relaxed font-sans">
                      {proj.desc}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 relative z-10">
                    <button 
                      onClick={() => handleToggleStar(proj.id)}
                      className="p-2 rounded-full text-[#5B5E67] dark:text-[#8B91A0] hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-all cursor-pointer"
                    >
                      <Star className={`w-4 h-4 ${proj.starred ? "text-amber-400 fill-amber-400" : ""}`} />
                    </button>
                    <button 
                      onClick={() => handleDeleteProject(proj.id)}
                      className="p-2 rounded-full text-[#5B5E67] dark:text-[#8B91A0] hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer"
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

      {/* CREATE NEW PROJECT MODAL */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />

            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#181C23] border border-[#E0E2ED] dark:border-[#31353D] rounded-[28px] p-6 shadow-[0_24px_60px_rgba(15,23,42,0.16)] z-10 space-y-4"
            >
              <h3 className="text-lg font-bold text-[#181C23] dark:text-[#E0E2ED] flex items-center gap-2 font-display">
                <FolderPlus className="w-5 h-5 text-[#0A84FF]" />
                <span>New Project</span>
              </h3>
              <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6] font-sans">Create a clean space to store ideas and notes.</p>

              <form onSubmit={handleCreateProject} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#5B5E67] dark:text-[#C0C6D6] uppercase tracking-widest pl-1">Project Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Enter project name..."
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl px-4 py-3 outline-none focus:border-[#0A84FF] text-sm text-[#181C23] dark:text-[#E0E2ED] select-text"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#5B5E67] dark:text-[#C0C6D6] uppercase tracking-widest pl-1">Category</label>
                  <select 
                    value={newCat} 
                    onChange={(e) => setNewCat(e.target.value)}
                    className="w-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl px-4 py-3 outline-none focus:border-[#0A84FF] text-sm text-[#181C23] dark:text-[#E0E2ED] cursor-pointer"
                  >
                    <option value="AI Development">AI Development</option>
                    <option value="Data Engineering">Data Engineering</option>
                    <option value="Design">Design</option>
                    <option value="General">General</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#5B5E67] dark:text-[#C0C6D6] uppercase tracking-widest pl-1">Description</label>
                  <textarea 
                    placeholder="Describe your project..."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    rows={3}
                    className="w-full bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl px-4 py-3 outline-none focus:border-[#0A84FF] text-sm text-[#181C23] dark:text-[#E0E2ED] resize-none select-text"
                  />
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button 
                    type="button" 
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-2.5 rounded-full bg-[#F4F5F7] dark:bg-[#262A32] text-xs font-semibold text-[#181C23] dark:text-[#E0E2ED] hover:bg-[#EBEDF8] dark:hover:bg-[#31353D] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-2.5 rounded-full bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 text-xs font-semibold text-white shadow-sm cursor-pointer"
                  >
                    Create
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
