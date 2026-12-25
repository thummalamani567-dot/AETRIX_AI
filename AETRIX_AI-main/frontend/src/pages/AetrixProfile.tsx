import React, { useState, useRef, useEffect } from "react";
import { 
  ArrowLeft, MoreVertical, Edit2, Calendar, Crown, Shield, 
  MessageSquare, Star, Download, Settings, LogOut, Check, Camera,
  User, Mail, Key, Bell, Globe, Database, HelpCircle, Info, Lock
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AetrixProfileProps {
  userEmail: string;
  userName: string;
  userAvatar?: string;
  profilesTableMissing?: boolean;
  onBack: () => void;
  onLogout: () => void;
  onNavigateToSettings: () => void;
  onUpdateProfile: (name: string, email: string, avatar?: string) => Promise<void>;
  onChangePassword?: (currentPass: string, newPass: string) => Promise<void>;
  addToast: (message: string, type?: "success" | "error" | "info") => void;
}

export default function AetrixProfile({ 
  userEmail, 
  userName, 
  userAvatar,
  profilesTableMissing = false,
  onBack, 
  onLogout, 
  onNavigateToSettings,
  onUpdateProfile,
  onChangePassword,
  addToast
}: AetrixProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempName, setTempName] = useState(userName);
  const [tempEmail, setTempEmail] = useState(userEmail);
  const [avatarSeed, setAvatarSeed] = useState(1);
  const [customAvatar, setCustomAvatar] = useState(userAvatar || "");
  const [activeModal, setActiveModal] = useState<string | null>(null);

  useEffect(() => {
    setTempName(userName);
  }, [userName]);

  useEffect(() => {
    setTempEmail(userEmail);
    setNewEmail(userEmail);
  }, [userEmail]);

  useEffect(() => {
    setCustomAvatar(userAvatar || "");
  }, [userAvatar]);

  // Image Select & Crop states
  const [showCropModal, setShowCropModal] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState("");
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Form states for dialogs
  const [currPass, setCurrPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [newEmail, setNewEmail] = useState(userEmail);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setCropImageSrc(event.target.result as string);
          setZoom(1);
          setPanX(0);
          setPanY(0);
          setShowCropModal(true);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - panX, y: e.clientY - panY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPanX(e.clientX - dragStart.x);
    setPanY(e.clientY - dragStart.y);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({ x: e.touches[0].clientX - panX, y: e.touches[0].clientY - panY });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    setPanX(e.touches[0].clientX - dragStart.x);
    setPanY(e.touches[0].clientY - dragStart.y);
  };

  const handleSaveCrop = () => {
    const image = new Image();
    image.src = cropImageSrc;
    image.onload = async () => {
      const canvas = document.createElement("canvas");
      const size = 256;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#0b0f19";
        ctx.fillRect(0, 0, size, size);

        const imgWidth = image.width;
        const imgHeight = image.height;
        
        let drawWidth = size;
        let drawHeight = size;
        
        if (imgWidth > imgHeight) {
          drawWidth = size * (imgWidth / imgHeight);
        } else {
          drawHeight = size * (imgHeight / imgWidth);
        }
        
        const finalWidth = drawWidth * zoom;
        const finalHeight = drawHeight * zoom;
        
        const scaleRatio = size / 192;
        const adjustedPanX = panX * scaleRatio;
        const adjustedPanY = panY * scaleRatio;
        
        const x = (size - finalWidth) / 2 + adjustedPanX;
        const y = (size - finalHeight) / 2 + adjustedPanY;
        
        ctx.drawImage(image, x, y, finalWidth, finalHeight);
        
        const croppedBase64 = canvas.toDataURL("image/jpeg", 0.9);
        try {
          await onUpdateProfile(tempName, userEmail, croppedBase64);
          setCustomAvatar(croppedBase64);
          setShowCropModal(false);
        } catch (err) {
          // Error is handled/displayed by the caller
        }
      }
    };
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = tempName.trim();
    if (!trimmedName) {
      addToast("Display name cannot be empty.", "error");
      return;
    }
    if (trimmedName.length < 2) {
      addToast("Display name must be at least 2 characters.", "error");
      return;
    }
    
    try {
      await onUpdateProfile(trimmedName, userEmail, customAvatar);
      setIsEditing(false);
      setActiveModal(null);
    } catch (err) {
      // Keep modal open so the user can correct the name
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currPass) {
      addToast("Please enter your current password.", "error");
      return;
    }
    if (!newPass) {
      addToast("Please enter a new password.", "error");
      return;
    }
    if (newPass.length < 6) {
      addToast("New password must be at least 6 characters.", "error");
      return;
    }

    try {
      if (onChangePassword) {
        await onChangePassword(currPass, newPass);
        setCurrPass("");
        setNewPass("");
        setActiveModal(null);
      }
    } catch (err: any) {
      addToast(err.message || "Failed to update password.", "error");
    }
  };

  const handleAvatarChange = () => {
    setAvatarSeed(prev => prev + 1);
  };

  return (
    <div className="absolute inset-0 w-full h-[100dvh] max-h-[100dvh] dot-sky-bg-soft text-[#0F172A] font-sans flex flex-col overflow-y-auto select-none z-30" id="aetrix-profile-screen">
      {/* Dynamic Star background and glowing neon blur */}
      <div className="absolute top-0 inset-x-0 h-[450px] bg-gradient-to-b from-[#0f172a] to-transparent opacity-60 pointer-events-none" />
      <div className="absolute w-[450px] h-[450px] rounded-full bg-gradient-to-r from-[#1E90FF]/10 to-[#00BFFF]/5 blur-3xl -top-10 left-1/2 transform -translate-x-1/2 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.012)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

      {/* Header with Back button & Option menu */}
      <header className="h-[64px] shrink-0 border-b border-white/25 flex items-center justify-between px-5 relative z-40 bg-[#007FFF]/80 backdrop-blur-xl sticky top-0 text-white">
        <button 
          onClick={onBack}
          className="p-2 text-[#334155] hover:text-white hover:bg-[#F2F6FB] rounded-xl transition-all cursor-pointer flex items-center justify-center"
          id="profile-back-btn"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-bold tracking-[0.2em] text-sm text-white absolute left-1/2 transform -translate-x-1/2">
          AETRIX <span className="text-[#007FFF]">AI</span>
        </span>
        <button 
          onClick={onNavigateToSettings}
          className="p-2 text-[#334155] hover:text-white hover:bg-[#F2F6FB] rounded-xl transition-all cursor-pointer flex items-center justify-center"
        >
          <MoreVertical className="w-5 h-5" />
        </button>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-lg mx-auto w-full px-5 py-8 relative z-20 space-y-7">
        
        {/* Title Group */}
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">My Profile</h1>
          <p className="text-[#475569] text-xs">Manage your account and settings</p>
          <div className="w-24 h-[1.5px] bg-gradient-to-r from-transparent via-[#00BFFF] to-transparent mx-auto mt-2 opacity-60" />
        </div>

        {/* HERO CARD - Mani Edits layout */}
        <div 
          className="relative bg-gradient-to-b from-white to-[#F4F8FE] border border-slate-900/[0.07] rounded-[30px] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.7),0_0_40px_rgba(0,191,255,0.04)] overflow-hidden flex flex-col sm:flex-row items-center gap-6"
          id="profile-hero-card"
        >
          {/* Planet Earth Curve Accent inside Card Background */}
          <div className="absolute right-0 bottom-0 w-[200px] h-[200px] rounded-full bg-gradient-to-tl from-[#00BFFF]/20 via-[#1E90FF]/5 to-transparent blur-xl pointer-events-none translate-x-12 translate-y-12" />
          <div className="absolute right-0 bottom-0 w-[140px] h-[140px] rounded-full border-t border-l border-slate-900/[0.06] bg-[#007FFF]/8 pointer-events-none translate-x-14 translate-y-14" />

          {/* Avatar Area */}
          <div 
            onClick={triggerFileSelect}
            className="relative group shrink-0 cursor-pointer"
            title="Tap to change profile picture"
          >
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-[#007FFF] to-[#2698FF] blur-lg opacity-45 group-hover:opacity-75 transition-opacity" />
            <div className="relative w-28 h-28 rounded-full p-0.5 bg-gradient-to-r from-[#007FFF] to-[#2698FF] shadow-[0_0_20px_rgba(0,191,255,0.3)]">
              <div className="w-full h-full rounded-full bg-[#EEF5FF] overflow-hidden flex items-center justify-center relative">
                <img 
                  src={customAvatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${userName}-${avatarSeed}`} 
                  alt="Avatar" 
                  className={`rounded-full bg-[#0d1222] ${customAvatar ? 'w-full h-full object-cover' : 'w-24 h-24 object-contain'}`} 
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-[#F3F6FA] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
            
            {/* Camera Switch Badge */}
            <button 
              onClick={(e) => {
                e.stopPropagation();
                triggerFileSelect();
              }}
              className="absolute bottom-0 right-0 p-1.5 rounded-full bg-[#007FFF] border border-[#0d1222] text-black hover:bg-white transition-all shadow-md cursor-pointer"
              title="Upload new profile picture"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* User Meta info */}
          <div className="flex-1 text-center sm:text-left space-y-2 relative z-10 w-full">
            <div className="space-y-1">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h3 className="text-xl font-bold text-[#0F172A] tracking-wide">{userName}</h3>
                <div className="w-4 h-4 rounded-full bg-[#007FFF] flex items-center justify-center text-black shrink-0" title="Verified Identity Node">
                  <Check className="w-2.5 h-2.5 stroke-[4px]" />
                </div>
              </div>
              <div className="flex items-center justify-center sm:justify-start gap-1.5 pt-0.5">
                <span className="text-[10px] text-[#475569] font-mono tracking-wider">SECURE IDENTITY ACTIVE</span>
              </div>
            </div>

            {/* Premium Badges row */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <span className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-[#1E90FF]/20 to-[#00BFFF]/20 border border-[#007FFF]/30 rounded-full text-[10px] font-semibold text-[#007FFF] tracking-wider uppercase">
                <Crown className="w-3.5 h-3.5" />
                Premium Member
              </span>
              <span className="flex items-center gap-1 text-[10px] text-[#64748B] font-medium">
                <Calendar className="w-3 h-3 text-[#94A3B8]" />
                Member since May 2024
              </span>
            </div>
          </div>

          {/* Edit Button right-top alignment */}
          <button 
            onClick={() => setActiveModal("edit-profile")}
            className="absolute top-5 right-5 flex items-center gap-1.5 px-3 py-1.5 bg-[#F2F6FB] border border-slate-900/[0.08] rounded-lg text-xs text-[#334155] hover:text-white hover:bg-slate-200/70 transition-all cursor-pointer font-medium"
          >
            <Edit2 className="w-3.5 h-3.5 text-[#007FFF]" />
            <span>Edit Profile</span>
          </button>
        </div>

        {profilesTableMissing && (
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-3xl p-5 space-y-4 shadow-xl text-left" id="profiles-missing-warning">
            <div className="flex gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                <Database className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-amber-300">Supabase Setup Action Required</h4>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  The <code className="text-amber-200">profiles</code> database table or <code className="text-amber-200 text-xs">avatars</code> storage bucket was not found in your Supabase project. To resolve this automatically, please copy the migration script below and paste it into your Supabase SQL Editor.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(`-- Create profiles table\ncreate table if not exists public.profiles (\n  id uuid references auth.users on delete cascade primary key,\n  full_name text,\n  avatar_url text,\n  updated_at timestamp with time zone default timezone('utc'::text, now()) not null\n);\n\nalter table public.profiles enable row level security;\n\ncreate policy "Public profiles are viewable by everyone." on public.profiles for select using (true);\ncreate policy "Users can insert their own profile." on public.profiles for insert with check (auth.uid() = id);\ncreate policy "Users can update their own profile." on public.profiles for update using (auth.uid() = id);\n\ncreate or replace function public.handle_new_user()\nreturns trigger as $$\nbegin\n  insert into public.profiles (id, full_name, avatar_url, updated_at)\n  values (new.id, coalesce(new.raw_user_metadata->>'full_name', ''), coalesce(new.raw_user_metadata->>'avatar_url', ''), now());\n  return new;\nend;\n$$ language plpgsql security definer;\n\ndrop trigger if exists on_auth_user_created on auth.users;\ncreate trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();\n\ninsert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;\nalter table storage.objects enable row level security;\ncreate policy "Avatar images are publicly accessible." on storage.objects for select using (bucket_id = 'avatars');\ncreate policy "Anyone can upload an avatar." on storage.objects for insert with check (bucket_id = 'avatars');\ncreate policy "Anyone can update their own avatar." on storage.objects for update using (bucket_id = 'avatars');`);
                  addToast("SQL schema copied to clipboard!", "success");
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold hover:bg-amber-500/30 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Copy Setup SQL</span>
              </button>
              <a
                href="https://supabase.com/dashboard"
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-[#F2F6FB] border border-slate-900/[0.08] text-[#334155] text-xs font-semibold hover:bg-slate-200/70 transition-all cursor-pointer flex items-center gap-1"
              >
                <span>Open Supabase Console</span>
                <Globe className="w-3.5 h-3.5 text-[#475569]" />
              </a>
            </div>
          </div>
        )}

        {/* Section Heading */}
        <div className="flex items-center gap-2 px-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#007FFF] shadow-[0_0_6px_#00BFFF]" />
          <h4 className="text-xs font-bold text-[#475569] uppercase tracking-widest">Account & Settings</h4>
        </div>

        {/* List items container with custom icons and actions */}
        <div className="bg-white/95 border border-slate-900/[0.07] shadow-[0_14px_34px_rgba(15,23,42,0.08)] rounded-3xl overflow-hidden shadow-2xl divide-y divide-slate-900/[0.06]">
          {[
            { id: "edit-profile", icon: User, title: "Edit Profile", desc: "Update your name, email, and profile picture" },
            { id: "change-password", icon: Shield, title: "Account & Security", desc: "Manage your password and security settings" },
            { id: "subscription", icon: Crown, title: "Subscription", desc: "View your plan and billing details" },
            { id: "chat-history", icon: MessageSquare, title: "Chat History", desc: "View and manage your conversation history" },
            { id: "favorites", icon: Star, title: "Favorites", desc: "View all your favorite chats" },
            { id: "downloads", icon: Download, title: "Downloads", desc: "View your downloaded files" },
            { id: "settings", icon: Settings, title: "Settings", desc: "Customize your app preferences", action: onNavigateToSettings }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button 
                key={item.id}
                onClick={() => {
                  if (item.action) {
                    item.action();
                  } else {
                    setActiveModal(item.id);
                  }
                }}
                className="w-full flex items-center justify-between p-4 hover:bg-[#F5F9FF] transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#F2F6FB] border border-slate-900/[0.08] flex items-center justify-center shrink-0 group-hover:border-[#007FFF]/30 transition-all">
                    <Icon className="w-4.5 h-4.5 text-[#475569] group-hover:text-[#007FFF] transition-colors" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1E293B] group-hover:text-white transition-colors">{item.title}</p>
                    <p className="text-xs text-[#475569] truncate">{item.desc}</p>
                  </div>
                </div>
                <div className="text-[#94A3B8] group-hover:text-[#007FFF] transition-colors ml-4 shrink-0 text-sm font-bold">
                  ➔
                </div>
              </button>
            );
          })}
        </div>

        {/* Logout System Button */}
        <button 
          onClick={onLogout}
          className="w-full border border-red-500/20 bg-rose-50 hover:bg-rose-100 rounded-2xl p-4.5 text-center transition-all duration-300 cursor-pointer flex flex-col items-center justify-center gap-1 group"
          id="profile-logout-btn"
        >
          <div className="flex items-center gap-2 text-rose-600 group-hover:text-rose-700 font-semibold text-sm">
            <LogOut className="w-4 h-4 text-red-500 shrink-0" />
            <span>Logout</span>
          </div>
          <span className="text-[10px] text-[#64748B]">Sign out from your account</span>
        </button>

      </main>

      {/* Dynamic Popups for each action modal */}
      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveModal(null)}
              className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm"
            />

            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-sm bg-white border border-slate-900/10 rounded-[24px] p-6 shadow-2xl z-10"
            >
              {/* Modal 1: EDIT PROFILE */}
              {activeModal === "edit-profile" && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <h3 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
                    <User className="w-5 h-5 text-[#007FFF]" />
                    <span>Edit Profile Settings</span>
                  </h3>
                  
                  {/* Tappable Profile Picture in Modal */}
                  <div className="flex flex-col items-center justify-center py-1 space-y-1 select-none">
                    <div 
                      onClick={triggerFileSelect}
                      className="relative w-20 h-20 rounded-full p-0.5 bg-gradient-to-r from-[#007FFF] to-[#2698FF] cursor-pointer group shrink-0 shadow-lg shadow-[#00BFFF]/10 hover:shadow-[#00BFFF]/20 transition-all"
                      title="Tap to change profile picture"
                    >
                      <div className="w-full h-full rounded-full bg-[#EEF5FF] overflow-hidden flex items-center justify-center relative">
                        <img 
                          src={customAvatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${userName}-${avatarSeed}`} 
                          alt="Avatar" 
                          className={`rounded-full bg-[#0d1222] ${customAvatar ? 'w-full h-full object-cover' : 'w-14 h-14 object-contain'}`} 
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-[#F3F6FA] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Camera className="w-4 h-4 text-white" />
                        </div>
                      </div>
                      <div className="absolute bottom-0 right-0 p-1 rounded-full bg-[#007FFF] text-black shadow-md border border-[#0d1222]">
                        <Camera className="w-2.5 h-2.5" />
                      </div>
                    </div>
                    <span className="text-[9px] text-[#64748B] font-semibold uppercase tracking-wider">Tap image to change</span>
                  </div>

                  <div className="space-y-3">
                    <div className="bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl px-4 py-3 focus-within:border-[#007FFF]/50 transition-all flex items-center">
                      <User className="w-4 h-4 text-[#64748B] mr-2 shrink-0" />
                      <input 
                        type="text" 
                        value={tempName}
                        onChange={(e) => setTempName(e.target.value)}
                        placeholder="Full Name"
                        className="w-full bg-transparent border-none outline-none text-white text-sm select-text"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button 
                      type="button" 
                      onClick={() => setActiveModal(null)}
                      className="flex-1 py-2.5 rounded-xl border border-slate-900/[0.08] text-xs font-semibold text-[#334155] hover:bg-[#F2F6FB] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#007FFF] to-[#2698FF] text-xs font-semibold text-white hover:opacity-95 shadow-md cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              )}

              {/* Modal 2: ACCOUNT & SECURITY / PASSWORD */}
              {activeModal === "change-password" && (
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <h3 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
                    <Shield className="w-5 h-5 text-[#007FFF]" />
                    <span>Change Password</span>
                  </h3>
                  <p className="text-xs text-[#475569]">Change your secure login password key.</p>

                  <div className="space-y-3">
                    <div className="bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl px-4 py-3 focus-within:border-[#007FFF]/50 transition-all flex items-center">
                      <Key className="w-4 h-4 text-[#64748B] mr-2 shrink-0" />
                      <input 
                        type="password" 
                        value={currPass}
                        onChange={(e) => setCurrPass(e.target.value)}
                        placeholder="Current Password"
                        className="w-full bg-transparent border-none outline-none text-white text-sm select-text"
                      />
                    </div>

                    <div className="bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl px-4 py-3 focus-within:border-[#007FFF]/50 transition-all flex items-center">
                      <Key className="w-4 h-4 text-[#64748B] mr-2 shrink-0" />
                      <input 
                        type="password" 
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        placeholder="New Password"
                        className="w-full bg-transparent border-none outline-none text-white text-sm select-text"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button 
                      type="button" 
                      onClick={() => setActiveModal(null)}
                      className="flex-1 py-2.5 rounded-xl border border-slate-900/[0.08] text-xs font-semibold text-[#334155] hover:bg-[#F2F6FB] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#007FFF] to-[#2698FF] text-xs font-semibold text-white hover:opacity-95 shadow-md cursor-pointer"
                    >
                      Update Key
                    </button>
                  </div>
                </form>
              )}

              {/* Modal 3: SUBSCRIPTION */}
              {activeModal === "subscription" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
                    <Crown className="w-5 h-5 text-amber-400" />
                    <span>Your Subscription Plan</span>
                  </h3>
                  
                  <div className="p-4 bg-amber-400/5 border border-amber-400/20 rounded-2xl text-left space-y-2">
                    <p className="text-xs font-bold text-amber-300 tracking-widest uppercase">AETRIX PRO PLAN</p>
                    <p className="text-xl font-extrabold text-[#0F172A]">$19.99 <span className="text-xs font-normal text-[#475569]">/ month</span></p>
                    <p className="text-[11px] text-[#334155]">Renewing automatically on May 24, 2027.</p>
                  </div>

                  <ul className="text-xs text-[#475569] text-left space-y-1.5 list-disc pl-4 font-sans">
                    <li>Unlimited query generation bandwidth</li>
                    <li>Access to premium multimodal neural models</li>
                    <li>Priority GPU scheduling queue latency (~14ms)</li>
                    <li>Full projects memory and vector databases</li>
                  </ul>

                  <button 
                    onClick={() => setActiveModal(null)}
                    className="w-full py-2.5 bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl text-xs font-semibold text-[#1E293B] hover:bg-slate-200/70 transition-colors cursor-pointer"
                  >
                    Close Plan Panel
                  </button>
                </div>
              )}

              {/* Modal 4: CHAT HISTORY */}
              {activeModal === "chat-history" && (() => {
                const emailKey = userEmail || "guest";
                const mainConvs = (() => { try { return JSON.parse(localStorage.getItem(`aetrix_conversations_${emailKey}`) || "[]"); } catch { return []; } })();
                const toolConvs = (() => { try { return JSON.parse(localStorage.getItem(`aetrix_features_history_${emailKey}`) || "[]"); } catch { return []; } })();
                const totalBytes = JSON.stringify(mainConvs).length + JSON.stringify(toolConvs).length;
                const formattedSize = totalBytes > 1024 * 1024 ? `${(totalBytes / (1024 * 1024)).toFixed(2)} MB` : `${(totalBytes / 1024).toFixed(1)} KB`;
                const totalCount = mainConvs.length + toolConvs.length;
                return (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-[#007FFF]" />
                    <span>Chat History Sync</span>
                  </h3>
                  <p className="text-xs text-[#475569]">Your chat records stored locally for this account.</p>

                  <div className="p-4 bg-[#F2F6FB] border border-slate-900/[0.08] rounded-2xl text-left space-y-2 font-mono text-[10px]">
                    <p className="text-[#475569]">MAIN CHATS: {mainConvs.length}</p>
                    <p className="text-[#475569]">AI TOOL SESSIONS: {toolConvs.length}</p>
                    <p className="text-[#475569]">STORAGE USED: {formattedSize}</p>
                    <p className="text-[#007FFF]">STATUS: {totalCount > 0 ? "ACTIVE" : "EMPTY"}</p>
                  </div>

                  <button 
                    onClick={() => {
                      if (totalCount === 0) {
                        addToast("No chat history to clear.", "info");
                        setActiveModal(null);
                        return;
                      }
                      if (window.confirm("Permanently clear all saved chats and AI tool sessions for this account?")) {
                        localStorage.removeItem(`aetrix_conversations_${emailKey}`);
                        localStorage.removeItem(`aetrix_features_history_${emailKey}`);
                        ["chat", "translate", "summarizer", "cody", "resume", "pdf", "code-gen", "study"].forEach((id) =>
                          localStorage.removeItem(`aetrix_active_conv_${id}`)
                        );
                        addToast("All saved chat history cleared.", "success");
                        setActiveModal(null);
                      }
                    }}
                    className="w-full py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl text-xs font-semibold text-rose-600 transition-colors cursor-pointer"
                  >
                    Clear All Shards
                  </button>
                </div>
                );
              })()}

              {/* Modal 5: FAVORITES */}
              {activeModal === "favorites" && (() => {
                const emailKey = userEmail || "guest";
                const starredProjects = (() => {
                  try { return JSON.parse(localStorage.getItem(`aetrix_projects_${emailKey}`) || "[]").filter((p: any) => p.starred); }
                  catch { return []; }
                })();
                const starredLibrary = (() => {
                  try { return JSON.parse(localStorage.getItem(`aetrix_library_${emailKey}`) || "[]").filter((i: any) => i.starred); }
                  catch { return []; }
                })();
                const hasFavorites = starredProjects.length > 0 || starredLibrary.length > 0;
                return (
                <div className="space-y-4 text-center">
                  <Star className="w-12 h-12 text-yellow-400 mx-auto" />
                  <h3 className="text-lg font-bold text-[#0F172A]">Favorites</h3>
                  <p className="text-xs text-[#475569]">Your starred Projects and Library templates appear here.</p>
                  
                  {!hasFavorites ? (
                    <div className="p-3 bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl text-xs text-[#475569] text-left">
                      No starred items yet. Star a Project or Library item to pin it here.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto text-left">
                      {starredProjects.map((p: any) => (
                        <div key={p.id} className="p-2.5 bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl">
                          <p className="text-xs font-semibold text-white">{p.name}</p>
                          <p className="text-[10px] text-[#007FFF]">Project · {p.category}</p>
                        </div>
                      ))}
                      {starredLibrary.map((item: any) => (
                        <div key={item.id} className="p-2.5 bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl">
                          <p className="text-xs font-semibold text-white">{item.title}</p>
                          <p className="text-[10px] text-amber-300">Library · {item.category}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <button 
                    onClick={() => setActiveModal(null)}
                    className="w-full py-2.5 bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl text-xs font-semibold text-[#1E293B] hover:bg-slate-200/70 transition-colors cursor-pointer"
                  >
                    Close Favorites
                  </button>
                </div>
                );
              })()}

              {/* Modal 6: DOWNLOADS */}
              {activeModal === "downloads" && (() => {
                const emailKey = userEmail || "guest";
                const savedFiles = (() => {
                  try { return JSON.parse(localStorage.getItem(`aetrix_library_${emailKey}`) || "[]").filter((i: any) => i.category === "Files" || i.fileName); }
                  catch { return []; }
                })();
                return (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
                    <Download className="w-5 h-5 text-[#007FFF]" />
                    <span>Saved Files</span>
                  </h3>
                  <p className="text-xs text-[#475569]">Files stored in your Neural Library workspace.</p>

                  {savedFiles.length === 0 ? (
                    <div className="p-3 bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl text-xs text-[#475569] text-center">
                      No files saved in current workspace.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto">
                      {savedFiles.map((file: any) => (
                        <div key={file.id} className="p-2.5 bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">{file.title}</p>
                            <p className="text-[10px] text-[#64748B] truncate">{file.fileName || "Saved document"}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const blob = new Blob([file.prompt || ""], { type: "text/plain" });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement("a");
                              a.href = url;
                              a.download = file.fileName || `${file.title}.txt`;
                              document.body.appendChild(a);
                              a.click();
                              document.body.removeChild(a);
                              URL.revokeObjectURL(url);
                              addToast(`Downloaded ${file.title}`, "success");
                            }}
                            className="p-1.5 rounded-lg bg-[#007FFF]/10 text-[#007FFF] hover:bg-[#007FFF]/15 cursor-pointer shrink-0"
                            title="Download file"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <button 
                    onClick={() => setActiveModal(null)}
                    className="w-full py-2.5 bg-[#F2F6FB] border border-slate-900/[0.08] rounded-xl text-xs font-semibold text-[#1E293B] hover:bg-slate-200/70 transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
                );
              })()}

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CROP MODAL */}
      <AnimatePresence>
        {showCropModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCropModal(false)}
              className="absolute inset-0 bg-slate-900/35 backdrop-blur-sm"
            />

            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-sm bg-white border border-slate-900/10 rounded-[24px] p-6 shadow-2xl z-10 space-y-5"
            >
              <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                <Camera className="w-5 h-5 text-[#007FFF]" />
                <span>Crop Profile Picture</span>
              </h3>
              <p className="text-xs text-[#475569]">Drag to position the image inside the frame, or use the zoom slider below.</p>

              {/* Crop Frame Area */}
              <div className="relative w-48 h-48 rounded-full border border-[#007FFF]/40 overflow-hidden mx-auto bg-[#050811] shadow-[0_0_25px_rgba(0,191,255,0.15)] select-none">
                <div 
                  className="w-full h-full relative overflow-hidden"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleMouseUp}
                >
                  <img 
                    src={cropImageSrc} 
                    alt="Source to crop" 
                    className="absolute max-w-none origin-center pointer-events-none"
                    style={{
                      transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
                      left: "50%",
                      top: "50%",
                      transformOrigin: "center",
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      marginTop: "-50%",
                      marginLeft: "-50%"
                    }}
                  />
                </div>
              </div>

              {/* Slider Controller */}
              <div className="space-y-2 pt-2">
                <div className="flex justify-between items-center text-[10px] font-bold text-[#475569] uppercase tracking-wider pl-1">
                  <span>Zoom Level</span>
                  <span className="text-[#007FFF] font-mono">{zoom.toFixed(1)}x</span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="4" 
                  step="0.05" 
                  value={zoom} 
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-200/70 rounded-lg appearance-none cursor-pointer accent-[#007FFF]"
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button 
                  type="button" 
                  onClick={() => setShowCropModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-900/[0.08] text-xs font-semibold text-[#334155] hover:bg-[#F2F6FB] cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="button"
                  onClick={handleSaveCrop}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#007FFF] to-[#2698FF] text-xs font-semibold text-white hover:opacity-95 shadow-md cursor-pointer"
                >
                  Apply Crop
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Hidden file input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="image/*" 
        className="hidden" 
      />
    </div>
  );
}
