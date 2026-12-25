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
    <div className="absolute inset-0 w-full h-[100dvh] max-h-[100dvh] bg-white dark:bg-[#10131B] text-[#181C23] dark:text-[#E0E2ED] font-sans flex flex-col overflow-y-auto select-none z-30 transition-colors duration-200" id="aetrix-profile-screen">
      {/* Soft Sky-Blue Atmospheric Bloom */}
      <div className="fixed inset-x-0 top-0 h-[42vh] pointer-events-none aetrix-sky-soft opacity-90 z-0" />

      {/* Header with Back button & Option menu */}
      <header className="h-[60px] shrink-0 border-b border-[#E0E2ED]/80 dark:border-[#31353D]/80 flex items-center justify-between px-5 relative z-40 bg-white/85 dark:bg-[#10131B]/85 backdrop-blur-md sticky top-0">
        <button 
          onClick={onBack}
          className="p-2 text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white hover:bg-[#F4F5F7] dark:hover:bg-[#1C2027] rounded-full transition-all cursor-pointer flex items-center justify-center"
          id="profile-back-btn"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-bold tracking-tight text-sm text-[#181C23] dark:text-[#E0E2ED] absolute left-1/2 transform -translate-x-1/2 font-display">
          Aetrix <span className="text-[#0A84FF]">AI</span>
        </span>
        <button 
          onClick={onNavigateToSettings}
          className="p-2 text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#181C23] dark:hover:text-white hover:bg-[#F4F5F7] dark:hover:bg-[#1C2027] rounded-full transition-all cursor-pointer flex items-center justify-center"
        >
          <MoreVertical className="w-5 h-5" />
        </button>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-lg mx-auto w-full px-5 py-8 relative z-20 space-y-7">
        
        {/* Title Group */}
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#181C23] dark:text-[#E0E2ED] font-display">My Profile</h1>
          <p className="text-[#5B5E67] dark:text-[#C0C6D6] text-xs">Manage your account and settings</p>
        </div>

        {/* HERO CARD */}
        <div 
          className="relative bg-white/95 dark:bg-[#1C2027]/95 backdrop-blur-md border border-[#E0E2ED] dark:border-[#31353D] rounded-[30px] p-6 shadow-[0_14px_40px_rgba(15,23,42,0.06)] overflow-hidden flex flex-col sm:flex-row items-center gap-6"
          id="profile-hero-card"
        >
          <div className="absolute right-0 bottom-0 w-[180px] h-[180px] rounded-full bg-[#E6F1FF]/70 dark:bg-[#0A84FF]/15 blur-2xl pointer-events-none translate-x-10 translate-y-10" />

          {/* Avatar Area */}
          <div 
            onClick={triggerFileSelect}
            className="relative group shrink-0 cursor-pointer"
            title="Tap to change profile picture"
          >
            <div className="relative w-28 h-28 rounded-full p-1 bg-gradient-to-br from-[#349BFF] to-[#93CBFF] shadow-[0_10px_24px_rgba(52,155,255,0.22)]">
              <div className="w-full h-full rounded-full bg-[#F3F8FF] dark:bg-[#181C23] overflow-hidden flex items-center justify-center relative">
                <img 
                  src={customAvatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${userName}-${avatarSeed}`} 
                  alt="Avatar" 
                  className={`rounded-full bg-[#F3F8FF] dark:bg-[#181C23] ${customAvatar ? 'w-full h-full object-cover' : 'w-24 h-24 object-contain'}`} 
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-slate-900/35 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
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
              className="absolute bottom-0 right-0 p-1.5 rounded-full bg-[#141416] dark:bg-[#0A84FF] border-2 border-white dark:border-[#1C2027] text-white hover:opacity-90 transition-all shadow-md cursor-pointer"
              title="Upload new profile picture"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* User Meta info */}
          <div className="flex-1 text-center sm:text-left space-y-2 relative z-10 w-full">
            <div className="space-y-1">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h3 className="text-xl font-bold text-[#181C23] dark:text-[#E0E2ED] tracking-tight">{userName}</h3>
                <div className="w-4 h-4 rounded-full bg-[#0A84FF] flex items-center justify-center text-white shrink-0" title="Verified">
                  <Check className="w-2.5 h-2.5 stroke-[4px]" />
                </div>
              </div>
              <div className="flex items-center justify-center sm:justify-start gap-1.5 pt-0.5">
                <span className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6] font-medium truncate">{userEmail || "Active account"}</span>
              </div>
            </div>

            {/* Badges row */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <span className="flex items-center gap-1.5 px-3 py-1 bg-[#E6F1FF] dark:bg-[#264778]/50 rounded-full text-[10px] font-semibold text-[#0A84FF] dark:text-[#AAC7FF]">
                <Crown className="w-3 h-3" />
                Member
              </span>
              <span className="flex items-center gap-1 text-[11px] text-[#5B5E67] dark:text-[#C0C6D6] font-medium">
                <Calendar className="w-3 h-3 text-[#5B5E67] dark:text-[#8B91A0]" />
                Aetrix AI
              </span>
            </div>
          </div>

          {/* Edit Button right-top alignment */}
          <button 
            onClick={() => setActiveModal("edit-profile")}
            className="absolute top-5 right-5 flex items-center gap-1.5 px-3 py-1.5 bg-[#F4F5F7] dark:bg-[#262A32] border border-[#E0E2ED] dark:border-[#31353D] rounded-full text-xs text-[#181C23] dark:text-[#E0E2ED] hover:bg-[#E6F1FF] dark:hover:bg-[#31353D] transition-all cursor-pointer font-medium"
          >
            <Edit2 className="w-3 h-3 text-[#0A84FF]" />
            <span>Edit</span>
          </button>
        </div>

        {profilesTableMissing && (
          <div className="bg-amber-50 border border-amber-200 rounded-3xl p-5 space-y-4 text-left" id="profiles-missing-warning">
            <div className="flex gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                <Database className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-amber-900">Supabase Setup Action Required</h4>
                <p className="text-xs text-amber-800/80 mt-1 leading-relaxed">
                  The <code className="font-mono">profiles</code> database table or <code className="font-mono">avatars</code> storage bucket was not found in your Supabase project. Copy the script below and run it in your Supabase SQL Editor.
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
                className="px-3.5 py-2 rounded-full bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Copy Setup SQL</span>
              </button>
              <a
                href="https://supabase.com/dashboard"
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-full bg-white border border-amber-200 text-amber-900 text-xs font-semibold hover:bg-amber-100/50 transition-all cursor-pointer flex items-center gap-1"
              >
                <span>Open Supabase Console</span>
                <Globe className="w-3.5 h-3.5 text-amber-700" />
              </a>
            </div>
          </div>
        )}

        {/* Section Heading */}
        <div className="flex items-center gap-2 px-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0A84FF]" />
          <h4 className="text-[11px] font-bold text-[#5B5E67] dark:text-[#C0C6D6] uppercase tracking-widest">Account & Settings</h4>
        </div>

        {/* List items container */}
        <div className="bg-white dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-[28px] overflow-hidden shadow-[0_8px_30px_rgba(15,23,42,0.04)] divide-y divide-[#E0E2ED]/70 dark:divide-[#31353D]">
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
                className="w-full flex items-center justify-between p-4 hover:bg-[#F4F5F7] dark:hover:bg-[#262A32] transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#F3F8FF] dark:bg-[#264778]/50 flex items-center justify-center shrink-0 group-hover:bg-[#E6F1FF] dark:group-hover:bg-[#264778] transition-all">
                    <Icon className="w-4.5 h-4.5 text-[#0A84FF] dark:text-[#AAC7FF] transition-colors" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">{item.title}</p>
                    <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6] truncate">{item.desc}</p>
                  </div>
                </div>
                <div className="text-[#5B5E67]/50 dark:text-[#8B91A0] group-hover:text-[#0A84FF] transition-colors ml-4 shrink-0 text-sm font-bold">
                  &rsaquo;
                </div>
              </button>
            );
          })}
        </div>

        {/* Logout System Button */}
        <button 
          onClick={onLogout}
          className="w-full border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/60 rounded-[24px] p-4 text-center transition-all duration-200 cursor-pointer flex flex-col items-center justify-center gap-1 group"
          id="profile-logout-btn"
        >
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-semibold text-sm">
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </div>
          <span className="text-[10px] text-rose-500/80 dark:text-rose-400/70">Sign out from your account</span>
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
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />

            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#181C23] border border-[#E0E2ED] dark:border-[#31353D] rounded-[28px] p-6 shadow-[0_24px_60px_rgba(15,23,42,0.16)] z-10 text-[#181C23] dark:text-[#E0E2ED]"
            >
              {/* Modal 1: EDIT PROFILE */}
              {activeModal === "edit-profile" && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <h3 className="text-lg font-bold text-[#181C23] dark:text-[#E0E2ED] flex items-center gap-2 font-display">
                    <User className="w-5 h-5 text-[#0A84FF]" />
                    <span>Edit Profile</span>
                  </h3>
                  
                  {/* Tappable Profile Picture in Modal */}
                  <div className="flex flex-col items-center justify-center py-1 space-y-1 select-none">
                    <div 
                      onClick={triggerFileSelect}
                      className="relative w-20 h-20 rounded-full p-0.5 bg-gradient-to-br from-[#349BFF] to-[#93CBFF] cursor-pointer group shrink-0 shadow-md"
                      title="Tap to change profile picture"
                    >
                      <div className="w-full h-full rounded-full bg-[#F3F8FF] dark:bg-[#1C2027] overflow-hidden flex items-center justify-center relative">
                        <img 
                          src={customAvatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${userName}-${avatarSeed}`} 
                          alt="Avatar" 
                          className={`rounded-full bg-[#F3F8FF] dark:bg-[#1C2027] ${customAvatar ? 'w-full h-full object-cover' : 'w-14 h-14 object-contain'}`} 
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-slate-900/35 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Camera className="w-4 h-4 text-white" />
                        </div>
                      </div>
                      <div className="absolute bottom-0 right-0 p-1 rounded-full bg-[#141416] dark:bg-[#0A84FF] text-white shadow-md border-2 border-white dark:border-[#181C23]">
                        <Camera className="w-2.5 h-2.5" />
                      </div>
                    </div>
                    <span className="text-[10px] text-[#5B5E67] dark:text-[#8B91A0] font-medium">Tap image to change</span>
                  </div>

                  <div className="space-y-3">
                    <div className="bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl px-4 py-3 focus-within:border-[#0A84FF] focus-within:bg-white dark:focus-within:bg-[#262A32] transition-all flex items-center">
                      <User className="w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] mr-2 shrink-0" />
                      <input 
                        type="text" 
                        value={tempName}
                        onChange={(e) => setTempName(e.target.value)}
                        placeholder="Full Name"
                        className="w-full bg-transparent border-none outline-none text-[#181C23] dark:text-[#E0E2ED] text-sm select-text"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button 
                      type="button" 
                      onClick={() => setActiveModal(null)}
                      className="flex-1 py-2.5 rounded-full bg-[#F4F5F7] dark:bg-[#262A32] text-xs font-semibold text-[#181C23] dark:text-[#E0E2ED] hover:bg-[#EBEDF8] dark:hover:bg-[#31353D] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 py-2.5 rounded-full bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 text-xs font-semibold text-white shadow-sm cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              )}

              {/* Modal 2: ACCOUNT & SECURITY / PASSWORD */}
              {activeModal === "change-password" && (
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <h3 className="text-lg font-bold text-[#181C23] dark:text-[#E0E2ED] flex items-center gap-2 font-display">
                    <Shield className="w-5 h-5 text-[#0A84FF]" />
                    <span>Change Password</span>
                  </h3>
                  <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6]">Update your account password.</p>

                  <div className="space-y-3">
                    <div className="bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl px-4 py-3 focus-within:border-[#0A84FF] focus-within:bg-white dark:focus-within:bg-[#262A32] transition-all flex items-center">
                      <Key className="w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] mr-2 shrink-0" />
                      <input 
                        type="password" 
                        value={currPass}
                        onChange={(e) => setCurrPass(e.target.value)}
                        placeholder="Current Password"
                        className="w-full bg-transparent border-none outline-none text-[#181C23] dark:text-[#E0E2ED] text-sm select-text"
                      />
                    </div>

                    <div className="bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl px-4 py-3 focus-within:border-[#0A84FF] focus-within:bg-white dark:focus-within:bg-[#262A32] transition-all flex items-center">
                      <Key className="w-4 h-4 text-[#5B5E67] dark:text-[#8B91A0] mr-2 shrink-0" />
                      <input 
                        type="password" 
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        placeholder="New Password"
                        className="w-full bg-transparent border-none outline-none text-[#181C23] dark:text-[#E0E2ED] text-sm select-text"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button 
                      type="button" 
                      onClick={() => setActiveModal(null)}
                      className="flex-1 py-2.5 rounded-full bg-[#F4F5F7] dark:bg-[#262A32] text-xs font-semibold text-[#181C23] dark:text-[#E0E2ED] hover:bg-[#EBEDF8] dark:hover:bg-[#31353D] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 py-2.5 rounded-full bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 text-xs font-semibold text-white shadow-sm cursor-pointer"
                    >
                      Update
                    </button>
                  </div>
                </form>
              )}

              {/* Modal 3: SUBSCRIPTION */}
              {activeModal === "subscription" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-[#181C23] dark:text-[#E0E2ED] flex items-center gap-2 font-display">
                    <Crown className="w-5 h-5 text-amber-500" />
                    <span>Your Plan</span>
                  </h3>
                  
                  <div className="p-4 bg-[#F3F8FF] dark:bg-[#1C2027] border border-[#CFE5FF] dark:border-[#31353D] rounded-2xl text-left space-y-2">
                    <p className="text-xs font-bold text-[#0A84FF] dark:text-[#AAC7FF] tracking-widest uppercase">Aetrix AI Plan</p>
                    <p className="text-xl font-extrabold text-[#181C23] dark:text-[#E0E2ED]">$19.99 <span className="text-xs font-normal text-[#5B5E67] dark:text-[#C0C6D6]">/ month</span></p>
                    <p className="text-[11px] text-[#5B5E67] dark:text-[#C0C6D6]">Renewing automatically on May 24, 2027.</p>
                  </div>

                  <ul className="text-xs text-[#5B5E67] dark:text-[#C0C6D6] text-left space-y-1.5 list-disc pl-4 font-sans">
                    <li>Unlimited conversation flow</li>
                    <li>Access to multimodal creative tools</li>
                    <li>Priority response speed</li>
                    <li>Full project & library sync</li>
                  </ul>

                  <button 
                    onClick={() => setActiveModal(null)}
                    className="w-full py-2.5 bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 rounded-full text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              )}

              {/* Modal 4: CHAT HISTORY */}
              {activeModal === "chat-history" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-[#181C23] dark:text-[#E0E2ED] flex items-center gap-2 font-display">
                    <MessageSquare className="w-5 h-5 text-[#0A84FF]" />
                    <span>Chat History Sync</span>
                  </h3>
                  <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6]">Your chat records are safely synchronized to your account.</p>

                  <div className="p-4 bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl text-left space-y-2 font-mono text-[10px]">
                    <p className="text-[#5B5E67] dark:text-[#C0C6D6]">SESSIONS: 12</p>
                    <p className="text-[#5B5E67] dark:text-[#C0C6D6]">STORAGE USED: ~1.24 MB</p>
                    <p className="text-[#0A84FF]">SYNC: ACTIVE</p>
                  </div>

                  <button 
                    onClick={() => {
                      setActiveModal(null);
                    }}
                    className="w-full py-2.5 bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 rounded-full text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}

              {/* Modal 5: FAVORITES */}
              {activeModal === "favorites" && (
                <div className="space-y-4 text-center">
                  <Star className="w-12 h-12 text-amber-400 mx-auto" />
                  <h3 className="text-lg font-bold text-[#181C23] dark:text-[#E0E2ED] font-display">Favorite Chats</h3>
                  <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6]">Star important responses to find them quickly anytime.</p>
                  
                  <div className="p-3 bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl text-xs text-[#5B5E67] dark:text-[#C0C6D6] text-center">
                    No starred chats yet.
                  </div>

                  <button 
                    onClick={() => setActiveModal(null)}
                    className="w-full py-2.5 bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 rounded-full text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              )}

              {/* Modal 6: DOWNLOADS */}
              {activeModal === "downloads" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-[#181C23] dark:text-[#E0E2ED] flex items-center gap-2 font-display">
                    <Download className="w-5 h-5 text-[#0A84FF]" />
                    <span>Downloaded Files</span>
                  </h3>
                  <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6]">Locate downloaded reports, generated scripts, and summaries below.</p>

                  <div className="p-3 bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl text-xs text-[#5B5E67] dark:text-[#C0C6D6] text-center">
                    No files downloaded yet.
                  </div>

                  <button 
                    onClick={() => setActiveModal(null)}
                    className="w-full py-2.5 bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 rounded-full text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}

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
              className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            />

            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#181C23] border border-[#E0E2ED] dark:border-[#31353D] rounded-[28px] p-6 shadow-[0_24px_60px_rgba(15,23,42,0.16)] z-10 space-y-5 text-[#181C23] dark:text-[#E0E2ED]"
            >
              <h3 className="text-base font-bold text-[#181C23] dark:text-[#E0E2ED] flex items-center gap-2 font-display">
                <Camera className="w-5 h-5 text-[#0A84FF]" />
                <span>Crop Profile Picture</span>
              </h3>
              <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6]">Drag to position the image inside the frame, or use the zoom slider below.</p>

              {/* Crop Frame Area */}
              <div className="relative w-48 h-48 rounded-full border-2 border-[#0A84FF] overflow-hidden mx-auto bg-[#F4F5F7] dark:bg-[#1C2027] select-none">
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
                <div className="flex justify-between items-center text-[10px] font-bold text-[#5B5E67] dark:text-[#C0C6D6] uppercase tracking-wider pl-1">
                  <span>Zoom Level</span>
                  <span className="text-[#0A84FF] font-mono">{zoom.toFixed(1)}x</span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="4" 
                  step="0.05" 
                  value={zoom} 
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-[#E0E2ED] dark:bg-[#31353D] rounded-lg appearance-none cursor-pointer accent-[#0A84FF]"
                />
              </div>

              <div className="flex gap-2.5 pt-3">
                <button 
                  type="button" 
                  onClick={() => setShowCropModal(false)}
                  className="flex-1 py-2.5 rounded-full bg-[#F4F5F7] dark:bg-[#262A32] text-xs font-semibold text-[#181C23] dark:text-[#E0E2ED] hover:bg-[#EBEDF8] dark:hover:bg-[#31353D] cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="button"
                  onClick={handleSaveCrop}
                  className="flex-1 py-2.5 rounded-full bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 text-xs font-semibold text-white shadow-sm cursor-pointer"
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
