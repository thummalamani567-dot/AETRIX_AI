import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Home, BookOpen } from "lucide-react";
import {
  AetrixCloudAvatar,
  AetrixCloudMark,
  AetrixThoughtBubble,
  CloudMood,
} from "./components/AetrixCloudAvatar";
import AetrixChatWorkspace from "./components/AetrixChatWorkspace";
import AetrixCloudPage from "./components/AetrixCloudPage";
import AetrixFeaturesPage from "./components/AetrixFeaturesPage";
import AetrixToolPages from "./components/AetrixToolPages";
import AetrixLogin from "./components/AetrixLogin";
import AetrixProfile from "./components/AetrixProfile";
import AetrixSettings from "./components/AetrixSettings";
import AetrixProjects from "./components/AetrixProjects";
import AetrixLibrary from "./components/AetrixLibrary";
import AetrixApiHub from "./components/apiHub/AetrixApiHub";
import Toast, { ToastMessage } from "./components/Toast";
import { ThemeProvider } from "./context/ThemeContext";
import { ChatStoreProvider } from "./context/ChatStoreContext";
import { getSupabase, isSupabaseConfigured } from "./supabase";
import {
  auth as fbAuth,
  testConnection,
  getUserProfile,
  saveUserProfile,
  logOutFirebase,
  resolveGoogleRedirectResult,
  isVerifiedAdminUser,
} from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import { sanitizeUserError } from "./utils/safeFetchJson";

function SplashScreen({ userName, onContinue }: { userName?: string; onContinue: () => void }) {
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(0);
  const firstName =
    userName && userName !== "Guest" && userName !== "AETRIX User"
      ? userName.split(" ")[0]
      : "there";

  useEffect(() => {
    const t1 = setTimeout(() => setStage(1), 220);
    const t2 = setTimeout(() => setStage(2), 950);
    const t3 = setTimeout(() => setStage(3), 1850);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  const bubbleText =
    stage === 2
      ? `Hey ${firstName}!`
      : stage === 3
        ? "What can I take off your plate?"
        : "";

  const mood: CloudMood = stage === 3 ? "happy" : "greeting";

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-[#10131B] overflow-hidden font-sans select-none transition-colors duration-200"
      id="aetrix-splash-screen"
    >
      {/* Animated Sky-Blue Radial Bloom */}
      <motion.div
        initial={{ opacity: 0, scale: 0.72 }}
        animate={{ opacity: stage >= 1 ? 1 : 0, scale: stage >= 1 ? 1 : 0.72 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-x-0 top-0 h-[72%] pointer-events-none aetrix-sky-bloom"
      />

      {/* Center Stage: Thought Bubble + Blue Puffy Cloud + Copy */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pb-4">
        <div className="relative flex flex-col items-center">
          <div className="h-[68px] flex items-end justify-center mb-1 -translate-x-10">
            {bubbleText && <AetrixThoughtBubble text={bubbleText} />}
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.55, y: 26 }}
            animate={{
              opacity: stage >= 1 ? 1 : 0,
              scale: stage >= 1 ? 1 : 0.55,
              y: stage >= 1 ? 0 : 26,
            }}
            transition={{ type: "spring", stiffness: 200, damping: 18, mass: 0.9 }}
          >
            <AetrixCloudAvatar size={168} mood={mood} tint="blue" floating={true} />
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: stage >= 1 ? 1 : 0, y: stage >= 1 ? 0 : 18 }}
          transition={{ duration: 0.55, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-sm mt-6"
        >
          <h1 className="text-[28px] sm:text-3xl font-bold tracking-tight text-[#181C23] dark:text-[#E0E2ED] font-display text-balance">
            Meet Aetrix
          </h1>
          <p className="text-[#5B5E67] dark:text-[#C0C6D6] text-[15px] leading-relaxed mt-2.5 font-sans">
            Aetrix is your proactive, always-ready assistant built to save you time, effort, and hassle.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: stage >= 1 ? 1 : 0, y: stage >= 1 ? 0 : 16 }}
          transition={{ duration: 0.5, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-sm mt-10 flex flex-col items-center gap-3"
        >
          <p className="text-[11px] text-[#5B5E67]/80 dark:text-[#8B91A0] text-center leading-snug">
            Aetrix AI · CEO Thummala Mani · Published 9 Jun 2026
          </p>
          <button
            type="button"
            onClick={onContinue}
            className="w-full h-[52px] rounded-full bg-[#141416] dark:bg-[#0A84FF] hover:opacity-90 active:scale-[0.985] text-white text-sm font-semibold transition-all shadow-[0_8px_24px_rgba(17,19,24,0.18)] cursor-pointer"
            id="splash-continue-btn"
          >
            Continue
          </button>
        </motion.div>
      </div>

      {/* Minimal Bottom 3-Section Preview Dock: Home · Cloud · Library */}
      <div className="relative z-20 h-[64px] bg-white/95 dark:bg-[#10131B]/95 backdrop-blur-md border-t border-[#E0E2ED]/70 dark:border-[#31353D]/70 flex items-center justify-center gap-12 sm:gap-16 px-8 shrink-0">
        <button
          type="button"
          onClick={onContinue}
          className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#0A84FF] transition-colors cursor-pointer"
          aria-label="Home"
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-medium">Home</span>
        </button>
        <button
          type="button"
          onClick={onContinue}
          className="min-w-[60px] h-[42px] rounded-full bg-[#F4F5F7] dark:bg-[#1C2027] flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
          aria-label="Cloud"
        >
          <AetrixCloudMark className="w-6 h-6" variant="blue" />
        </button>
        <button
          type="button"
          onClick={onContinue}
          className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[#5B5E67] dark:text-[#C0C6D6] hover:text-[#0A84FF] transition-colors cursor-pointer"
          aria-label="Library"
        >
          <BookOpen className="w-5 h-5" />
          <span className="text-[10px] font-medium">Library</span>
        </button>
      </div>
    </div>
  );
}

const VALID_PATHS = [
  "/",
  "/chat",
  "/cloud",
  "/library",
  "/login",
  "/signup",
  "/features",
  "/features/chat",
  "/features/translate",
  "/features/summarizer",
  "/features/cody",
  "/features/resume",
  "/features/pdf",
  "/features/code-gen",
  "/features/study",
  "/profile",
  "/settings",
  "/projects",
  "/api-hub",
];

function AppShell() {
  const [showSplash, setShowSplash] = useState(true);
  const [profilesTableMissing] = useState(false);
  const [currentPath, setCurrentPath] = useState(() => {
    const path = window.location.pathname;
    return VALID_PATHS.includes(path) || path.startsWith("/features/") ? path : "/";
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
  const [isAdmin, setIsAdmin] = useState(() => isVerifiedAdminUser(fbAuth.currentUser));
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hasVisitedCloud, setHasVisitedCloud] = useState(
    () => window.location.pathname === "/cloud"
  );
  const [hasVisitedLibrary, setHasVisitedLibrary] = useState(
    () => window.location.pathname === "/library"
  );

  useEffect(() => {
    if (currentPath === "/cloud") setHasVisitedCloud(true);
    if (currentPath === "/library") setHasVisitedLibrary(true);
  }, [currentPath]);

  const recentToastRef = React.useRef<Map<string, number>>(new Map());

  const addToast = (message: string, type: "success" | "error" | "info" = "info") => {
    const cleanMessage = type === "error" ? sanitizeUserError(message) : message;
    if (!cleanMessage.trim()) return;
    const key = `${type}:${cleanMessage.toLowerCase()}`;
    const now = Date.now();
    const lastShown = recentToastRef.current.get(key) || 0;
    if (now - lastShown < 4500) return;
    recentToastRef.current.set(key, now);

    const id = `${now}-${Math.floor(Math.random() * 1000000)}`;
    setToasts((prev) => {
      if (prev.some((t) => t.type === type && t.message === cleanMessage)) return prev;
      const next = [...prev, { id, type, message: cleanMessage }];
      return next.length > 2 ? next.slice(next.length - 2) : next;
    });
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  const navigate = (path: string) => {
    window.history.pushState({}, "", path);
    setCurrentPath(path);
  };

  const handleLogoutReset = () => {
    setIsLoggedIn(false);
    setIsAdmin(false);
    setUserEmail("guest@aetrix.ai");
    setUserName("Guest");
    setUserAvatar("");
    localStorage.removeItem("aetrix_is_logged_in");
    localStorage.removeItem("aetrix_auth_provider");
    localStorage.removeItem("aetrix_user_email");
    localStorage.removeItem("aetrix_user_name");
    localStorage.removeItem("aetrix_user_avatar");
    localStorage.removeItem("aetrix_session_token");
    logOutFirebase().catch((err) => {
      console.warn("Firebase sign-out warning:", err);
    });
    if (isSupabaseConfigured()) {
      getSupabase().auth.signOut().catch(() => {});
    }
    addToast("Signed out.", "success");
    navigate("/chat");
  };

  // Auto-advance splash screen gently after greeting animation finishes
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 3400);
    return () => clearTimeout(timer);
  }, []);

  // Test Firestore connection on app mount
  useEffect(() => {
    testConnection().then((ok) => {
      if (ok) {
        console.log("Aetrix AI Firestore connection initialized successfully.");
      }
    });
  }, []);

  // Securely restore the logged-in session from Firebase (including redirect flow) or Guest mode
  useEffect(() => {
    resolveGoogleRedirectResult().then(({ result, error }) => {
      if (error) {
        const code = error?.code || "";
        if (code === "auth/unauthorized-domain") {
          addToast("This domain isn't authorized for Google sign-in yet. You can continue as Guest.", "error");
        } else if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
          addToast("Google sign-in could not be completed. Please try again.", "error");
        }
        return;
      }
      if (!result?.user) return;
      const user = result.user;
      const email = user.email || "";
      const name = user.displayName || email.split("@")[0] || "AETRIX User";
      const avatar = user.photoURL || "";
      localStorage.setItem("aetrix_auth_provider", "firebase");
      saveUserProfile({
        id: user.uid,
        fullName: name,
        email,
        avatarUrl: avatar,
        updatedAt: new Date().toISOString(),
      }).catch((err) => {
        console.warn("Could not sync profile after redirect:", err);
      });
      if (window.location.pathname === "/login" || window.location.pathname === "/signup") {
        addToast("Successfully signed in. Welcome to Aetrix AI!", "success");
        navigate("/chat");
      }
    });

    const unsubscribeFb = onAuthStateChanged(fbAuth, async (fbUser) => {
      if (fbUser) {
        setIsLoggedIn(true);
        setIsAdmin(isVerifiedAdminUser(fbUser));
        const email = fbUser.email || "";
        setUserEmail(email);
        const name = fbUser.displayName || email.split("@")[0] || "AETRIX User";
        const avatar = fbUser.photoURL || "";

        setUserName(name);
        setUserAvatar(avatar);
        localStorage.setItem("aetrix_is_logged_in", "true");
        localStorage.setItem("aetrix_auth_provider", "firebase");
        localStorage.setItem("aetrix_user_email", email);
        localStorage.setItem("aetrix_user_name", name);
        localStorage.setItem("aetrix_user_avatar", avatar);

        getUserProfile(fbUser.uid)
          .then((profile) => {
            if (!profile) return;
            const nextName = profile.fullName || name;
            const nextAvatar = profile.avatarUrl || avatar;
            setUserName(nextName);
            setUserAvatar(nextAvatar);
            localStorage.setItem("aetrix_user_name", nextName);
            localStorage.setItem("aetrix_user_avatar", nextAvatar);
          })
          .catch((err) => {
            console.warn("Could not retrieve Firestore user profile:", err);
          });
        return;
      }

      setIsAdmin(false);

      const authProvider = localStorage.getItem("aetrix_auth_provider");
      if (
        authProvider === "guest" &&
        localStorage.getItem("aetrix_is_logged_in") === "true"
      ) {
        setIsLoggedIn(true);
        setUserEmail("guest@aetrix.ai");
        setUserName("Guest User");
        setUserAvatar("");
        return;
      }

      if (authProvider === "supabase" && isSupabaseConfigured()) {
        try {
          const supabase = getSupabase();
          const { data, error } = await supabase.auth.getSession();
          const session = data?.session;
          if (session && !error) {
            const user = session.user;
            const name =
              user.user_metadata?.full_name || user.email?.split("@")[0] || "AETRIX User";
            const avatar = user.user_metadata?.avatar_url || "";
            setIsLoggedIn(true);
            setUserEmail(user.email || "");
            setUserName(name);
            setUserAvatar(avatar);
            localStorage.setItem("aetrix_is_logged_in", "true");
            localStorage.setItem("aetrix_user_email", user.email || "");
            localStorage.setItem("aetrix_user_name", name);
            localStorage.setItem("aetrix_user_avatar", avatar);
            return;
          }
        } catch (supaErr) {
          console.warn("Supabase session restore bypassed safely:", supaErr);
        }
      }

      // Clear stale login flags when no active session exists
      localStorage.removeItem("aetrix_is_logged_in");
      localStorage.removeItem("aetrix_auth_provider");
      localStorage.removeItem("aetrix_session_token");
      setIsLoggedIn(false);
      setUserEmail("guest@aetrix.ai");
      setUserName("Guest");
      setUserAvatar("");
    });

    return () => {
      unsubscribeFb();
    };
  }, []);

  // Listen to browser popstate events
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Redirect invalid paths to /chat; let guests immediately use Home, Cloud, Library, and tools
  useEffect(() => {
    if (showSplash) return;

    const isValid = VALID_PATHS.includes(currentPath) || currentPath.startsWith("/features/");
    if (!isValid) {
      navigate("/chat");
      return;
    }

    if (isLoggedIn && (currentPath === "/login" || currentPath === "/signup")) {
      navigate("/chat");
    }
  }, [showSplash, currentPath, isLoggedIn]);

  if (showSplash) {
    return <SplashScreen userName={userName} onContinue={() => setShowSplash(false)} />;
  }

  const toastContainer = <Toast toasts={toasts} removeToast={removeToast} />;
  const isHomeRoute =
    currentPath === "/" ||
    currentPath === "/chat" ||
    (!VALID_PATHS.includes(currentPath) && !currentPath.startsWith("/features/"));
  const isCloudRoute = currentPath === "/cloud";
  const isLibraryRoute = currentPath === "/library";
  const isPrimaryTabRoute = isHomeRoute || isCloudRoute || isLibraryRoute;

  const renderOverlayRoute = () => {
    if (currentPath === "/login" || currentPath === "/signup") {
      return (
        <AetrixLogin
          onBack={() => navigate("/chat")}
          onLoginSuccess={(email, token, name, _phone, avatar, provider) => {
            const effectiveProvider =
              provider || (email === "guest@aetrix.ai" ? "guest" : "firebase");
            setIsLoggedIn(true);
            setIsAdmin(effectiveProvider === "firebase" && isVerifiedAdminUser(fbAuth.currentUser));
            setUserEmail(email);
            setUserName(name);
            setUserAvatar(avatar || "");
            localStorage.setItem("aetrix_is_logged_in", "true");
            localStorage.setItem("aetrix_auth_provider", effectiveProvider);
            localStorage.setItem("aetrix_user_email", email);
            localStorage.setItem("aetrix_user_name", name);
            localStorage.setItem("aetrix_user_avatar", avatar || "");
            localStorage.setItem("aetrix_session_token", token);
            addToast(
              effectiveProvider === "guest"
                ? "Continuing as Guest."
                : "Successfully signed in. Welcome to Aetrix AI!",
              "success"
            );
            navigate("/chat");
          }}
        />
      );
    }

    if (currentPath === "/profile") {
      return (
        <AetrixProfile
          userName={isLoggedIn ? userName : "Guest"}
          userEmail={isLoggedIn ? userEmail : "guest@aetrix.ai"}
          userAvatar={isLoggedIn ? userAvatar : ""}
          profilesTableMissing={profilesTableMissing}
          onBack={() => navigate("/chat")}
          onLogout={async () => {
            try {
              await logOutFirebase();
            } catch (fbErr) {
              console.warn("Firebase signout error:", fbErr);
            }
            if (isSupabaseConfigured()) {
              try {
                await getSupabase().auth.signOut();
              } catch (err) {
                console.error("Error signing out of Supabase:", err);
              }
            }
            handleLogoutReset();
          }}
          onNavigateToSettings={() => navigate("/settings")}
          onUpdateProfile={async (name, email, avatar) => {
            const avatarUrl = avatar || userAvatar || "";
            let updated = false;

            if (fbAuth.currentUser) {
              try {
                await saveUserProfile({
                  id: fbAuth.currentUser.uid,
                  fullName: name,
                  email: fbAuth.currentUser.email || email,
                  avatarUrl: avatarUrl,
                  updatedAt: new Date().toISOString(),
                });
                updated = true;
              } catch (fbErr) {
                console.warn("Firestore profile save error:", fbErr);
              }
            }

            if (isSupabaseConfigured()) {
              try {
                const supabase = getSupabase();
                const {
                  data: { user },
                } = await supabase.auth.getUser();
                if (user) {
                  await (supabase.from("profiles") as any).upsert({
                    id: user.id,
                    full_name: name,
                    avatar_url: avatarUrl,
                    updated_at: new Date().toISOString(),
                  });
                  await supabase.auth.updateUser({
                    data: { full_name: name, avatar_url: avatarUrl },
                  });
                  updated = true;
                }
              } catch (supaErr) {
                console.warn("Supabase profile sync skipped:", supaErr);
              }
            }

            setUserName(name);
            setUserAvatar(avatarUrl);
            localStorage.setItem("aetrix_user_name", name);
            localStorage.setItem("aetrix_user_avatar", avatarUrl);

            if (updated) {
              addToast("Profile synced with cloud database.", "success");
            } else {
              addToast("Profile updated successfully.", "success");
            }
          }}
          onChangePassword={async (_currentPass, newPass) => {
            if (fbAuth.currentUser) {
              addToast(
                "Google sign-in accounts are managed securely via Google Security settings.",
                "info"
              );
              return;
            }
            if (isSupabaseConfigured()) {
              try {
                const supabase = getSupabase();
                const { error } = await supabase.auth.updateUser({
                  password: newPass,
                });
                if (error) throw new Error(error.message);
                addToast("Password changed successfully.", "success");
                return;
              } catch (supaErr: any) {
                throw new Error(supaErr.message || "Failed to update password.");
              }
            }
            addToast("Password updated for local session.", "success");
          }}
          addToast={addToast}
        />
      );
    }

    if (currentPath === "/settings") {
      return (
        <AetrixSettings
          onBack={() => navigate("/chat")}
          addToast={addToast}
          userEmail={isLoggedIn ? userEmail : "guest@aetrix.ai"}
          onLogout={isLoggedIn ? handleLogoutReset : undefined}
        />
      );
    }

    if (currentPath === "/projects") {
      return <AetrixProjects onBack={() => navigate("/chat")} addToast={addToast} />;
    }

    if (currentPath === "/api-hub") {
      if (!isAdmin) {
        return (
          <div className="fixed inset-0 z-40 bg-[#10131B] text-[#E0E2ED] flex flex-col items-center justify-center p-6 text-center">
            <h1 className="text-lg font-semibold mb-2">Admin Access Required</h1>
            <p className="text-sm text-[#8B91A0] max-w-sm mb-6">
              The API Hub is only available to the verified administrator account.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate("/chat")}
                className="px-4 h-10 rounded-full bg-[#1C2027] hover:bg-[#262A32] border border-[#31353D] text-sm font-medium text-[#E0E2ED] cursor-pointer"
              >
                Back to Chat
              </button>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="px-4 h-10 rounded-full bg-[#0A84FF] hover:bg-[#0073E0] text-sm font-medium text-white cursor-pointer"
              >
                Sign In
              </button>
            </div>
          </div>
        );
      }
      return (
        <AetrixApiHub
          onBack={() => navigate("/chat")}
          onOpenLogin={() => navigate("/login")}
          addToast={addToast}
        />
      );
    }

    if (currentPath === "/features") {
      return (
        <AetrixFeaturesPage
          userName={isLoggedIn ? userName : "Guest"}
          onBack={() => navigate("/chat")}
          onSelectTool={(toolId) => navigate(`/features/${toolId}`)}
        />
      );
    }

    if (currentPath.startsWith("/features/")) {
      const toolId = currentPath.substring("/features/".length);
      return (
        <AetrixToolPages
          toolId={toolId}
          userEmail={isLoggedIn ? userEmail : "guest@aetrix.ai"}
          onBack={() => navigate("/features")}
        />
      );
    }

    return null;
  };

  return (
    <ChatStoreProvider
      userEmail={isLoggedIn ? userEmail : "guest@aetrix.ai"}
      isLoggedIn={isLoggedIn}
    >
      {toastContainer}

      {/* Persistent Home Tab (never unmounted so chat, scroll, input, and streaming stay intact) */}
      <div
        className={isHomeRoute ? "block" : "hidden"}
        aria-hidden={!isHomeRoute}
      >
        <AetrixChatWorkspace
          isActive={isHomeRoute}
          isLoggedIn={isLoggedIn}
          userEmail={isLoggedIn ? userEmail : "guest@aetrix.ai"}
          userName={isLoggedIn ? userName : "Guest"}
          userAvatar={isLoggedIn ? userAvatar : ""}
          savedInputText={savedInputText}
          onSaveInputText={setSavedInputText}
          onOpenLogin={() => navigate("/login")}
          onOpenSignUp={() => navigate("/signup")}
          onLogout={handleLogoutReset}
          onOpenCloud={() => navigate("/cloud")}
          onOpenLibrary={() => navigate("/library")}
          onOpenFeatures={() => navigate("/features")}
          onOpenProjects={() => navigate("/projects")}
          isAdmin={isAdmin}
          onOpenApiHub={isAdmin ? () => navigate("/api-hub") : undefined}
          onOpenProfile={() => navigate("/profile")}
          onOpenSettings={() => navigate("/settings")}
        />
      </div>

      {/* Persistent Cloud Tab (lazy-mounted on first visit, preserved afterward) */}
      {hasVisitedCloud && (
        <div
          className={isCloudRoute ? "block" : "hidden"}
          aria-hidden={!isCloudRoute}
        >
          <AetrixCloudPage
            userEmail={isLoggedIn ? userEmail : "guest@aetrix.ai"}
            onOpenHome={() => navigate("/chat")}
            onOpenLibrary={() => navigate("/library")}
            addToast={addToast}
          />
        </div>
      )}

      {/* Persistent Library Tab (lazy-mounted on first visit, preserved afterward) */}
      {hasVisitedLibrary && (
        <div
          className={isLibraryRoute ? "block" : "hidden"}
          aria-hidden={!isLibraryRoute}
        >
          <AetrixLibrary
            onBack={() => navigate("/chat")}
            onOpenHome={() => navigate("/chat")}
            onOpenCloud={() => navigate("/cloud")}
            addToast={addToast}
          />
        </div>
      )}

      {/* Secondary routes overlay without destroying primary tab state */}
      {!isPrimaryTabRoute && renderOverlayRoute()}
    </ChatStoreProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}
