import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Cpu } from "lucide-react";
import AetrixLogo from "./components/AetrixLogo";
import AetrixDotOrb from "./components/AetrixDotOrb";
import AetrixChatWorkspace from "./pages/AetrixChatWorkspace";
import AetrixFeaturesPage from "./pages/AetrixFeaturesPage";
import AetrixToolPages from "./pages/AetrixToolPages";
import AetrixLogin from "./pages/AetrixLogin";
import AetrixSignUp from "./pages/AetrixSignUp";
import AetrixProfile from "./pages/AetrixProfile";
import AetrixSettings from "./pages/AetrixSettings";
import AetrixProjects from "./pages/AetrixProjects";
import AetrixLibrary from "./pages/AetrixLibrary";
import { ToastMessage } from "./components/Toast";
import AppLayout from "./layouts/AppLayout";
import { getSupabase, isSupabaseConfigured } from "./config/supabase";

function SplashScreen() {
  const [loadingText, setLoadingText] = useState("Initializing neural networks...");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const textSequence = [
      { delay: 400, text: "Synchronizing quantum models..." },
      { delay: 1000, text: "Authenticating security layers..." },
      { delay: 1600, text: "Injecting aesthetic overlays..." },
      { delay: 2100, text: "System fully online. Redirecting..." }
    ];

    const timeouts = textSequence.map(seq => 
      setTimeout(() => setLoadingText(seq.text), seq.delay)
    );

    const progressInterval = setInterval(() => {
      setProgress(p => Math.min(p + 4, 100));
    }, 100);

    return () => {
      timeouts.forEach(clearTimeout);
      clearInterval(progressInterval);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center dot-sky-bg overflow-hidden font-sans select-none"
      id="aetrix-splash-screen"
    >
      {/* Centered Meet Your Dot floating orb hero */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.55 }}
        className="relative z-10 flex flex-col items-center text-center px-6 max-w-sm"
      >
        <div className="mb-4">
          <AetrixDotOrb size="hero" state="thinking" />
        </div>

        <h1 className="text-2xl font-bold tracking-[0.22em] text-[#0F172A] font-display uppercase mt-2">
          AETRIX <span className="text-[#007FFF]">AI</span>
        </h1>
        <p className="text-xs text-[#64748B] mt-1.5 font-medium tracking-wide">
          Meet your intelligent companion
        </p>

        {/* Minimal thin loading bar */}
        <div className="w-48 h-[3px] bg-slate-900/10 rounded-full overflow-hidden mt-8 relative">
          <motion.div
            className="h-full bg-[#007FFF] rounded-full"
            animate={{ width: `${progress}%` }}
            transition={{ ease: "easeInOut" }}
          />
        </div>

        <div className="flex items-center gap-2 mt-3.5 text-[11px] font-medium text-[#64748B]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#007FFF] animate-pulse" />
          <span className="truncate max-w-[230px]">{loadingText}</span>
        </div>
      </motion.div>
    </div>
  );
}

function base64ToBlob(base64: string, mimeType: string = "image/jpeg") {
  const byteString = atob(base64.split(",")[1]);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mimeType });
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [profilesTableMissing, setProfilesTableMissing] = useState(false);
  const [currentPath, setCurrentPath] = useState(() => {
    const path = window.location.pathname;
    const validPaths = [
      "/", "/chat", "/login", "/signup", "/features", 
      "/features/chat", "/features/translate", "/features/summarizer", 
      "/features/cody", "/features/resume", "/features/pdf", 
      "/features/code-gen", "/features/study",
      "/profile", "/settings", "/projects", "/library"
    ];
    return validPaths.includes(path) || path.startsWith("/features/") ? path : "/";
  });
  
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem("aetrix_is_logged_in") === "true";
  });
  
  const [userEmail, setUserEmail] = useState(() => {
    return localStorage.getItem("aetrix_user_email") || "guest@aetrix.ai";
  });

  const [userName, setUserName] = useState(() => {
    return localStorage.getItem("aetrix_user_name") || "Guest";
  });

  const [userAvatar, setUserAvatar] = useState(() => {
    return localStorage.getItem("aetrix_user_avatar") || "";
  });
  
  const [savedInputText, setSavedInputText] = useState("");
  const [settingsSection, setSettingsSection] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (message: string, type: "success" | "error" | "info" = "info") => {
    const id = Date.now().toString() + "-" + Math.floor(Math.random() * 1000000);
    setToasts((prev) => [...prev, { id, type, message }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  const navigate = (path: string) => {
    window.history.pushState({}, "", path);
    setCurrentPath(path);
  };

  const navigateToSettings = (section?: string) => {
    setSettingsSection(section || null);
    navigate("/settings");
  };

  const clearAllAuthStorage = () => {
    localStorage.removeItem("aetrix_is_logged_in");
    localStorage.removeItem("aetrix_user_email");
    localStorage.removeItem("aetrix_user_name");
    localStorage.removeItem("aetrix_user_avatar");
    localStorage.removeItem("aetrix_session_token");
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured()) {
      try {
        await getSupabase().auth.signOut();
      } catch (err) {
        console.error("Error signing out of Supabase:", err);
      }
    }
    setIsLoggedIn(false);
    setUserEmail("guest@aetrix.ai");
    setUserName("Guest");
    setUserAvatar("");
    clearAllAuthStorage();
    addToast("AETRIX session reset completed.", "success");
    navigate("/login");
  };

  const handleClearChatHistory = () => {
    const emailKey = isLoggedIn ? userEmail : "guest";
    localStorage.removeItem(`aetrix_conversations_${emailKey}`);
    localStorage.removeItem(`aetrix_features_history_${emailKey}`);
    const toolIds = ["chat", "translate", "summarizer", "cody", "resume", "pdf", "code-gen", "study"];
    toolIds.forEach((id) => localStorage.removeItem(`aetrix_active_conv_${id}`));
  };

  // Apply persisted theme preset on mount
  useEffect(() => {
    try {
      const emailKey = isLoggedIn ? userEmail : "guest";
      const saved = JSON.parse(localStorage.getItem(`aetrix_settings_${emailKey}`) || "{}");
      if (saved?.theme) {
        document.documentElement.dataset.aetrixTheme = saved.theme;
      }
    } catch {
      // ignore storage errors
    }
  }, [isLoggedIn, userEmail]);

  // Run Splash Screen Timer
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2500); // 2.5 seconds
    return () => clearTimeout(timer);
  }, []);

  // Securely restore the logged-in session from Supabase on mount/restart
  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setIsLoggedIn(false);
      setUserEmail("guest@aetrix.ai");
      setUserName("Guest");
      setUserAvatar("");
      return;
    }

    const supabase = getSupabase();

    const fetchUserProfile = async (user: any) => {
      let name = user.user_metadata?.full_name || user.email?.split("@")[0] || "AETRIX User";
      let avatar = user.user_metadata?.avatar_url || "";
      
      try {
        const { data: profile, error: profileError } = await (supabase.from("profiles") as any)
          .select("full_name, avatar_url")
          .eq("id", user.id)
          .single();

        if (profileError) {
          if (profileError.code === "42P01") {
            setProfilesTableMissing(true);
          } else if (profileError.code === "PGRST116") {
            // Profile missing in table, let's insert it
            await (supabase.from("profiles") as any).insert({
              id: user.id,
              full_name: name,
              avatar_url: avatar,
              updated_at: new Date().toISOString()
            });
            setProfilesTableMissing(false);
          }
        } else if (profile) {
          name = (profile as any).full_name || name;
          avatar = (profile as any).avatar_url || avatar;
          setProfilesTableMissing(false);
        }
      } catch (err) {
        console.error("Error loading profile from DB:", err);
      }

      setIsLoggedIn(true);
      setUserEmail(user.email || "");
      setUserName(name);
      setUserAvatar(avatar);
      localStorage.setItem("aetrix_is_logged_in", "true");
      localStorage.setItem("aetrix_user_email", user.email || "");
      localStorage.setItem("aetrix_user_name", name);
      localStorage.setItem("aetrix_user_avatar", avatar);
    };

    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error || !session) {
        setIsLoggedIn(false);
        setUserEmail("guest@aetrix.ai");
        setUserName("Guest");
        setUserAvatar("");
        localStorage.removeItem("aetrix_is_logged_in");
        localStorage.removeItem("aetrix_user_email");
        localStorage.removeItem("aetrix_user_name");
        localStorage.removeItem("aetrix_user_avatar");
        localStorage.removeItem("aetrix_session_token");
        return;
      }

      const user = session.user;
      fetchUserProfile(user);
      localStorage.setItem("aetrix_session_token", session.access_token);
    }).catch(err => {
      console.warn("Resiliently handled getSession rejection:", err);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        const user = session.user;
        fetchUserProfile(user);
        localStorage.setItem("aetrix_session_token", session.access_token);
      } else {
        setIsLoggedIn(false);
        setUserEmail("guest@aetrix.ai");
        setUserName("Guest");
        setUserAvatar("");
        localStorage.removeItem("aetrix_is_logged_in");
        localStorage.removeItem("aetrix_user_email");
        localStorage.removeItem("aetrix_user_name");
        localStorage.removeItem("aetrix_user_avatar");
        localStorage.removeItem("aetrix_session_token");
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  // Listen to browser popstate events (e.g. back/forward browser buttons)
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Redirect invalid paths and protect routes
  useEffect(() => {
    if (showSplash) return;

    const validPaths = [
      "/", "/chat", "/login", "/signup", "/features", 
      "/features/chat", "/features/translate", "/features/summarizer", 
      "/features/cody", "/features/resume", "/features/pdf", 
      "/features/code-gen", "/features/study",
      "/profile", "/settings", "/projects", "/library"
    ];
    const isValid = validPaths.includes(currentPath) || currentPath.startsWith("/features/");
    if (!isValid) {
      if (isLoggedIn) {
        navigate("/chat");
      } else {
        navigate("/login");
      }
      return;
    }

    if (!isLoggedIn) {
      if (currentPath !== "/login" && currentPath !== "/signup") {
        navigate("/login");
        addToast("Please Login or Sign Up to access secure profile, settings, and workspace tools.", "error");
      }
    } else {
      if (currentPath === "/login" || currentPath === "/signup" || currentPath === "/") {
        navigate("/chat");
      }
    }
  }, [showSplash, currentPath, isLoggedIn]);

  // If splash is showing, render splash screen
  if (showSplash) {
    return <SplashScreen />;
  }

  // Render helper using shared AppLayout (global toast overlay)
  const withLayout = (content: React.ReactNode) => (
    <AppLayout toasts={toasts} removeToast={removeToast}>
      {content}
    </AppLayout>
  );

  // Render Login Screen
  if (currentPath === "/login") {
    return withLayout(
        <AetrixLogin 
          onBack={() => {
            addToast("Please log in, sign up, or continue as Guest to enter the workspace.", "info");
          }}
          onLoginSuccess={(email, token, name, phone, avatar) => {
            setIsLoggedIn(true);
            setUserEmail(email);
            setUserName(name);
            setUserAvatar(avatar || "");
            localStorage.setItem("aetrix_is_logged_in", "true");
            localStorage.setItem("aetrix_user_email", email);
            localStorage.setItem("aetrix_user_name", name);
            localStorage.setItem("aetrix_user_avatar", avatar || "");
            localStorage.setItem("aetrix_session_token", token);
            addToast("Successfully authenticated. Welcome to AETRIX AI!", "success");
            navigate("/chat");
          }}
          onNavigateToSignUp={() => {
            navigate("/signup");
          }}
        />
    );
  }

  // Render Sign Up Screen
  if (currentPath === "/signup") {
    return withLayout(
        <AetrixSignUp 
          onBack={() => {
            navigate("/login");
          }}
          onSignUpSuccess={(email, token, name, phone, avatar) => {
            setIsLoggedIn(true);
            setUserEmail(email);
            setUserName(name);
            setUserAvatar(avatar || "");
            localStorage.setItem("aetrix_is_logged_in", "true");
            localStorage.setItem("aetrix_user_email", email);
            localStorage.setItem("aetrix_user_name", name);
            localStorage.setItem("aetrix_user_avatar", avatar || "");
            localStorage.setItem("aetrix_session_token", token);
            addToast("Account successfully registered! Welcome to AETRIX AI.", "success");
            navigate("/chat");
          }}
          onNavigateToLogin={() => {
            navigate("/login");
          }}
        />
    );
  }

  // Render correct workspace based on current path
  if (currentPath === "/" || currentPath === "/chat") {
    return withLayout(
        <AetrixChatWorkspace 
          isLoggedIn={isLoggedIn}
          userEmail={isLoggedIn ? userEmail : "guest@aetrix.ai"}
          userName={isLoggedIn ? userName : "Guest"}
          userAvatar={isLoggedIn ? userAvatar : ""}
          savedInputText={savedInputText}
          onSaveInputText={setSavedInputText}
          onOpenLogin={() => {
            navigate("/login");
          }}
          onOpenSignUp={() => {
            navigate("/signup");
          }}
          onLogout={handleLogout}
          onOpenFeatures={() => {
            if (!isLoggedIn) {
              addToast("Please login or sign up to access AI Features.", "error");
            } else {
              navigate("/features");
            }
          }}
          onOpenProjects={() => {
            if (!isLoggedIn) {
              addToast("Please login or sign up to access Projects.", "error");
            } else {
              navigate("/projects");
            }
          }}
          onOpenLibrary={() => {
            if (!isLoggedIn) {
              addToast("Please login or sign up to access Neural Library.", "error");
            } else {
              navigate("/library");
            }
          }}
          onOpenProfile={() => {
            if (!isLoggedIn) {
              addToast("Please login or sign up to view Profile.", "error");
            } else {
              navigate("/profile");
            }
          }}
          onOpenSettings={(section?: string) => {
            if (!isLoggedIn) {
              addToast("Please login or sign up to view Settings.", "error");
            } else {
              navigateToSettings(section);
            }
          }}
        />
    );
  }

  if (currentPath === "/profile") {
    return withLayout(
        <AetrixProfile 
          userName={isLoggedIn ? userName : "Alex Design"}
          userEmail={isLoggedIn ? userEmail : "alex@aetrix.ai"}
          userAvatar={isLoggedIn ? userAvatar : ""}
          profilesTableMissing={profilesTableMissing}
          onBack={() => {
            navigate("/chat");
          }}
          onLogout={handleLogout}
          onNavigateToSettings={() => {
            navigateToSettings();
          }}
          onUpdateProfile={async (name, email, avatar) => {
            const localToken = localStorage.getItem("aetrix_session_token") || "";
            const isGuestSession = !isSupabaseConfigured() || localToken.startsWith("guest-token-") || userEmail === "guest@aetrix.ai";

            if (isGuestSession) {
              setUserName(name);
              setUserAvatar(avatar || "");
              localStorage.setItem("aetrix_user_name", name);
              localStorage.setItem("aetrix_user_avatar", avatar || "");
              addToast("Profile updated locally.", "success");
              return;
            }
            try {
              const supabase = getSupabase();
              const { data: { user }, error: userError } = await supabase.auth.getUser();
              if (userError || !user) {
                throw new Error("No active user session found.");
              }

              let avatarUrl = avatar || "";

              // Handle base64 image upload to Supabase Storage
              if (avatar && avatar.startsWith("data:image")) {
                const mimeType = avatar.match(/^data:(image\/[a-zA-Z0-9+]+);base64,/)?.[1] || "image/jpeg";
                const blob = base64ToBlob(avatar, mimeType);
                const fileName = `${user.id}/${Date.now()}.jpg`;

                let uploadResult = await supabase.storage
                  .from("avatars")
                  .upload(fileName, blob, {
                    contentType: mimeType,
                    upsert: true
                  });

                // Robust recovery if bucket is not found
                if (uploadResult.error && (uploadResult.error.message.includes("not found") || uploadResult.error.message.includes("Bucket"))) {
                  console.log("Bucket 'avatars' not found, attempting to create it...");
                  try {
                    await supabase.storage.createBucket("avatars", { public: true });
                    // Retry upload
                    uploadResult = await supabase.storage
                      .from("avatars")
                      .upload(fileName, blob, {
                        contentType: mimeType,
                        upsert: true
                      });
                  } catch (createErr) {
                    console.error("Failed to programmatically create avatars bucket:", createErr);
                  }
                }

                if (uploadResult.error) {
                  console.warn("Storage upload error, falling back to direct base64 storage:", uploadResult.error);
                  addToast("Avatar saved locally and synchronized with database.", "info");
                  avatarUrl = avatar; // Direct base64 fallback
                } else {
                  const { data: { publicUrl } } = supabase.storage
                    .from("avatars")
                    .getPublicUrl(fileName);

                  avatarUrl = publicUrl;
                }
              }

              // Update the database profiles table
              const { error: dbError } = await (supabase.from("profiles") as any)
                .upsert({
                  id: user.id,
                  full_name: name,
                  avatar_url: avatarUrl,
                  updated_at: new Date().toISOString()
                });

              let syncedWithDb = true;
              if (dbError && dbError.code !== "42P01") {
                console.warn("DB Profiles upsert failed (continuing with auth and local storage fallbacks):", dbError);
                syncedWithDb = false;
              }

              // Also update user metadata in Supabase Auth as a fallback
              await supabase.auth.updateUser({
                data: {
                  full_name: name,
                  avatar_url: avatarUrl
                }
              });

              setUserName(name);
              setUserAvatar(avatarUrl);
              localStorage.setItem("aetrix_user_name", name);
              localStorage.setItem("aetrix_user_avatar", avatarUrl);
              
              if (syncedWithDb) {
                addToast("Profile successfully synchronized with Supabase database.", "success");
              } else {
                addToast("Profile updated locally and inside authentication settings.", "info");
              }
            } catch (err: any) {
              addToast(err.message || "Failed to update profile", "error");
              throw err;
            }
          }}
          onChangePassword={async (currentPass, newPass) => {
            const localToken = localStorage.getItem("aetrix_session_token") || "";
            if (!isSupabaseConfigured() || localToken.startsWith("guest-token-") || userEmail === "guest@aetrix.ai") {
              throw new Error("Password changes require a signed-in Supabase email account.");
            }
            const supabase = getSupabase();
            const { error } = await supabase.auth.updateUser({
              password: newPass
            });
            if (error) {
              throw new Error(error.message);
            }
            addToast("Password changed successfully in Supabase.", "success");
          }}
          addToast={addToast}
        />
    );
  }

  if (currentPath === "/settings") {
    return withLayout(
        <AetrixSettings 
          onBack={() => {
            setSettingsSection(null);
            navigate("/profile");
          }}
          addToast={addToast}
          userEmail={isLoggedIn ? userEmail : "guest@aetrix.ai"}
          initialSection={settingsSection}
          onClearChatHistory={handleClearChatHistory}
          onLogout={handleLogout}
        />
    );
  }

  if (currentPath === "/projects") {
    return withLayout(
        <AetrixProjects 
          onBack={() => {
            navigate("/chat");
          }}
          onNavigate={navigate}
          addToast={addToast}
        />
    );
  }

  if (currentPath === "/library") {
    return withLayout(
        <AetrixLibrary 
          onBack={() => {
            navigate("/chat");
          }}
          onNavigate={navigate}
          addToast={addToast}
        />
    );
  }

  if (currentPath === "/features") {
    return withLayout(
        <AetrixFeaturesPage 
          userName={isLoggedIn ? userName : "Aetrix User"}
          onBack={() => {
            navigate("/chat");
          }}
          onNavigate={navigate}
          onSelectTool={(toolId) => {
            navigate(`/features/${toolId}`);
          }}
        />
    );
  }

  if (currentPath.startsWith("/features/")) {
    const toolId = currentPath.substring("/features/".length);
    return withLayout(
        <AetrixToolPages 
          toolId={toolId}
          userEmail={isLoggedIn ? userEmail : "guest@aetrix.ai"}
          onBack={() => {
            navigate("/features");
          }}
        />
    );
  }

  // Fallback (should theoretically not be reached due to path redirect effect)
  return withLayout(
      <AetrixChatWorkspace 
        isLoggedIn={isLoggedIn}
        userEmail={isLoggedIn ? userEmail : "guest@aetrix.ai"}
        userName={isLoggedIn ? userName : "Guest"}
        userAvatar={isLoggedIn ? userAvatar : ""}
        savedInputText={savedInputText}
        onSaveInputText={setSavedInputText}
        onOpenLogin={() => {
          navigate("/login");
        }}
        onOpenSignUp={() => {
          navigate("/signup");
        }}
        onLogout={handleLogout}
        onOpenFeatures={() => {
          if (!isLoggedIn) {
            addToast("Please login or sign up to access AI Features.", "error");
          } else {
            navigate("/features");
          }
        }}
        onOpenProjects={() => {
          if (!isLoggedIn) {
            addToast("Please login or sign up to access Projects.", "error");
          } else {
            navigate("/projects");
          }
        }}
        onOpenLibrary={() => {
          if (!isLoggedIn) {
            addToast("Please login or sign up to access Neural Library.", "error");
          } else {
            navigate("/library");
          }
        }}
        onOpenProfile={() => {
          if (!isLoggedIn) {
            addToast("Please login or sign up to view Profile.", "error");
          } else {
            navigate("/profile");
          }
        }}
        onOpenSettings={(section?: string) => {
          if (!isLoggedIn) {
            addToast("Please login or sign up to view Settings.", "error");
          } else {
            navigateToSettings(section);
          }
        }}
      />
  );
}
