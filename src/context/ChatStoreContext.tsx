import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import type {
  ChatAttachment,
  ChatConversation,
  ChatMessage,
  InFlightGeneration,
  RichContentPayload,
} from "../types/chat";

const META_START = "<<<AETRIX_META>>>";
const META_END = "<<<END_AETRIX_META>>>";

function splitStreamEnvelope(raw: string): { text: string; richContent?: RichContentPayload } {
  const startIdx = raw.indexOf(META_START);
  if (startIdx === -1) {
    // Hide partial trailing delimiter prefix (e.g. "<<<AET") during live streaming
    const maxPrefix = Math.min(raw.length, META_START.length - 1);
    for (let len = maxPrefix; len >= 2; len--) {
      if (META_START.startsWith(raw.slice(-len))) {
        return { text: raw.slice(0, -len).trimEnd() };
      }
    }
    return { text: raw };
  }
  const cleanText = raw.slice(0, startIdx).trimEnd();
  const endIdx = raw.indexOf(META_END, startIdx + META_START.length);
  if (endIdx === -1) {
    return { text: cleanText };
  }
  try {
    const jsonStr = raw.slice(startIdx + META_START.length, endIdx).trim();
    const parsed = JSON.parse(jsonStr) as RichContentPayload;
    return { text: cleanText, richContent: parsed };
  } catch {
    return { text: cleanText };
  }
}
import {
  auth as fbAuth,
  listChatSessions,
  saveChatSession,
  deleteChatSession,
  clearAllChatSessions,
} from "../firebase";
import { readJsonResponse, extractApiError, sanitizeUserError } from "../utils/safeFetchJson";

interface SendMessagePayload {
  text: string;
  images?: string[];
  imageNames?: string[];
  attachments?: ChatAttachment[];
  voiceNoteUrl?: string;
  customSystemInstruction?: string;
}

interface ChatStoreValue {
  conversations: ChatConversation[];
  activeConversationId: string | null;
  activeSessionTitle: string;
  messages: ChatMessage[];
  inputText: string;
  setInputText: (text: string) => void;
  activeFeatureId: string | null;
  setActiveFeatureId: (id: string | null) => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  selectedQuestionId: string | null;
  setSelectedQuestionId: (id: string | null) => void;
  inFlightByConv: Record<string, InFlightGeneration>;
  activeGeneration: InFlightGeneration | null;
  isActiveConvBusy: boolean;
  sendMessage: (payload: SendMessagePayload) => Promise<boolean>;
  regenerateMessage: (assistantMsgId: string) => Promise<boolean>;
  editAndResendMessage: (userMsgId: string, nextContent: string) => Promise<boolean>;
  selectConversation: (convId: string) => void;
  startNewChat: () => void;
  renameConversation: (convId: string, nextTitle: string) => void;
  deleteConversation: (convId: string) => void;
  clearAllConversations: () => void;
  updateMessageContent: (msgId: string, content: string) => void;
  saveScrollPosition: (convKey: string, top: number) => void;
  getScrollPosition: (convKey: string) => number | undefined;
  isNearBottomRef: React.MutableRefObject<boolean>;
}

const ChatStoreContext = createContext<ChatStoreValue | null>(null);

function getStorageKey(userEmail: string) {
  return `aetrix_conversations_${userEmail || "guest"}`;
}

function getActiveConvStorageKey(userEmail: string) {
  return `aetrix_active_conv_${userEmail || "guest"}`;
}

function loadLocalConversations(userEmail: string): ChatConversation[] {
  try {
    const raw = localStorage.getItem(getStorageKey(userEmail));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistLocalConversations(userEmail: string, list: ChatConversation[]) {
  try {
    localStorage.setItem(getStorageKey(userEmail), JSON.stringify(list));
  } catch {
    // Ignore localStorage quota errors; in-memory state stays intact
  }
}

export function ChatStoreProvider({
  userEmail,
  isLoggedIn,
  children,
}: {
  userEmail: string;
  isLoggedIn: boolean;
  children: React.ReactNode;
}) {
  const effectiveEmail = userEmail || "guest@aetrix.ai";

  const [conversations, setConversations] = useState<ChatConversation[]>(() =>
    loadLocalConversations(effectiveEmail)
  );
  const [activeConversationId, setActiveConversationId] = useState<string | null>(() => {
    try {
      const savedId = localStorage.getItem(getActiveConvStorageKey(effectiveEmail));
      const initialList = loadLocalConversations(effectiveEmail);
      if (savedId && initialList.some((c) => c.id === savedId)) {
        return savedId;
      }
      return null;
    } catch {
      return null;
    }
  });
  const [inputText, setInputTextState] = useState("");
  const [activeFeatureId, setActiveFeatureId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [inFlightByConv, setInFlightByConv] = useState<Record<string, InFlightGeneration>>({});

  // Refs for background async streaming, deduplication, and scroll persistence
  const conversationsRef = useRef<ChatConversation[]>(conversations);
  conversationsRef.current = conversations;

  const inFlightRef = useRef<Record<string, InFlightGeneration>>(inFlightByConv);
  inFlightRef.current = inFlightByConv;

  const scrollPositionsRef = useRef<Record<string, number>>({});
  const isNearBottomRef = useRef<boolean>(true);
  const emailRef = useRef(effectiveEmail);
  emailRef.current = effectiveEmail;

  // Reload conversations when user identity changes
  useEffect(() => {
    const localList = loadLocalConversations(effectiveEmail);
    setConversations(localList);
    try {
      const savedId = localStorage.getItem(getActiveConvStorageKey(effectiveEmail));
      if (savedId && localList.some((c) => c.id === savedId)) {
        setActiveConversationId(savedId);
      } else if (!activeConversationId) {
        setActiveConversationId(null);
      }
    } catch {
      // ignore storage errors
    }
  }, [effectiveEmail]);

  // Persist active conversation ID so refreshes restore the exact chat
  useEffect(() => {
    try {
      if (activeConversationId) {
        localStorage.setItem(getActiveConvStorageKey(effectiveEmail), activeConversationId);
      } else {
        localStorage.removeItem(getActiveConvStorageKey(effectiveEmail));
      }
    } catch {
      // ignore storage errors
    }
  }, [activeConversationId, effectiveEmail]);

  // Background merge from Firestore when signed in (never blocks UI)
  useEffect(() => {
    if (!isLoggedIn || !fbAuth.currentUser?.uid) return;
    let cancelled = false;
    listChatSessions(40)
      .then((remoteList) => {
        if (cancelled || remoteList.length === 0) return;
        setConversations((prevLocal) => {
          const map = new Map<string, ChatConversation>();
          for (const c of prevLocal) map.set(c.id, c);
          for (const rc of remoteList) {
            const existing = map.get(rc.id);
            if (!existing || rc.updatedAt > existing.updatedAt) {
              map.set(rc.id, rc);
            }
          }
          const merged = Array.from(map.values()).sort((a, b) => b.updatedAt - a.updatedAt);
          persistLocalConversations(emailRef.current, merged);
          return merged;
        });
      })
      .catch(() => {
        // Non-blocking offline-safe fallback
      });
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, effectiveEmail]);

  const upsertConversation = useCallback(
    (
      convId: string,
      title: string,
      updater: (prevMessages: ChatMessage[]) => ChatMessage[],
      syncToCloud = true
    ): ChatConversation => {
      let updatedConv: ChatConversation = {
        id: convId,
        title,
        messages: [],
        updatedAt: Date.now(),
      };

      setConversations((prevList) => {
        const idx = prevList.findIndex((c) => c.id === convId);
        const existing = idx !== -1 ? prevList[idx] : null;
        const nextMessages = updater(existing ? existing.messages : []);
        updatedConv = {
          id: convId,
          title: title || existing?.title || "New Chat",
          messages: nextMessages,
          updatedAt: Date.now(),
        };

        let nextList: ChatConversation[];
        if (idx !== -1) {
          nextList = [...prevList];
          nextList[idx] = updatedConv;
        } else {
          nextList = [updatedConv, ...prevList];
        }
        nextList.sort((a, b) => b.updatedAt - a.updatedAt);
        conversationsRef.current = nextList;
        persistLocalConversations(emailRef.current, nextList);
        return nextList;
      });

      if (syncToCloud && fbAuth.currentUser?.uid) {
        saveChatSession(updatedConv).catch(() => {
          // Offline-safe background sync
        });
      }
      return updatedConv;
    },
    []
  );

  const setInputText = useCallback((text: string) => {
    setInputTextState(text);
  }, []);

  const saveScrollPosition = useCallback((convKey: string, top: number) => {
    scrollPositionsRef.current[convKey] = Math.max(0, top);
  }, []);

  const getScrollPosition = useCallback((convKey: string) => {
    return scrollPositionsRef.current[convKey];
  }, []);

  const selectConversation = useCallback((convId: string) => {
    setActiveConversationId(convId);
    setSelectedQuestionId(null);
  }, []);

  const startNewChat = useCallback(() => {
    setActiveConversationId(null);
    setSelectedQuestionId(null);
    setIsSidebarOpen(false);
    isNearBottomRef.current = true;
  }, []);

  const renameConversation = useCallback((convId: string, nextTitle: string) => {
    const trimmed = nextTitle.trim();
    if (!trimmed) return;
    let updatedConv: ChatConversation | null = null;
    setConversations((prev) => {
      const next = prev.map((c) => {
        if (c.id !== convId) return c;
        updatedConv = { ...c, title: trimmed, updatedAt: Date.now() };
        return updatedConv;
      });
      persistLocalConversations(emailRef.current, next);
      return next;
    });
    if (updatedConv && fbAuth.currentUser?.uid) {
      saveChatSession(updatedConv).catch(() => {});
    }
  }, []);

  const deleteConversation = useCallback((convId: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== convId);
      persistLocalConversations(emailRef.current, next);
      return next;
    });
    setActiveConversationId((curr) => (curr === convId ? null : curr));
    delete scrollPositionsRef.current[convId];
    setInFlightByConv((prev) => {
      if (!prev[convId]) return prev;
      const copy = { ...prev };
      delete copy[convId];
      return copy;
    });
    if (fbAuth.currentUser?.uid) {
      deleteChatSession(convId).catch(() => {});
    }
  }, []);

  const clearAllConversations = useCallback(() => {
    const ids = conversationsRef.current.map((c) => c.id);
    setConversations([]);
    persistLocalConversations(emailRef.current, []);
    setActiveConversationId(null);
    setSelectedQuestionId(null);
    scrollPositionsRef.current = {};
    setInFlightByConv({});
    if (fbAuth.currentUser?.uid) {
      clearAllChatSessions(ids).catch(() => {});
    }
  }, []);

  const updateMessageContent = useCallback(
    (msgId: string, content: string) => {
      if (!activeConversationId) return;
      const existingConv = conversationsRef.current.find((c) => c.id === activeConversationId);
      if (!existingConv) return;
      upsertConversation(activeConversationId, existingConv.title, (prevMsgs) =>
        prevMsgs.map((m) => (m.id === msgId ? { ...m, content } : m))
      );
    },
    [activeConversationId, upsertConversation]
  );

  // Shared detached streaming runner used by sendMessage, regenerateMessage, and editAndResendMessage
  const startGenerationForHistory = useCallback(
    (
      targetConvId: string,
      targetTitle: string,
      historySnapshot: ChatMessage[],
      customSystemInstruction?: string
    ) => {
      const assistantId = `ai-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
      const initialGen: InFlightGeneration = {
        convId: targetConvId,
        assistantMessageId: assistantId,
        status: "loading",
        streamingText: "",
        startedAt: Date.now(),
      };
      inFlightRef.current = { ...inFlightRef.current, [targetConvId]: initialGen };
      setInFlightByConv((prev) => ({ ...prev, [targetConvId]: initialGen }));

      (async () => {
        let flushTimer: ReturnType<typeof setTimeout> | null = null;
        let finished = false;
        const clearFlush = () => {
          if (flushTimer !== null) {
            clearTimeout(flushTimer);
            flushTimer = null;
          }
        };

        try {
          const cleanHistory = historySnapshot.filter(
            (m) =>
              !m.isError &&
              !(
                m.role === "assistant" &&
                (m.content.startsWith("Could not reach Aetrix AI:") ||
                  m.content.startsWith("I couldn't complete that right now."))
              )
          );

          const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              stream: true,
              messages: (() => {
                const recent = cleanHistory.slice(-14);
                const mediaCutoff = Math.max(0, recent.length - 2);
                return recent.map((m, idx) => {
                  const includeMedia = m.role === "user" && idx >= mediaCutoff;
                  return {
                    role: m.role,
                    content: m.content,
                    image: includeMedia ? m.image : undefined,
                    imageName: includeMedia ? m.imageName : undefined,
                    images: includeMedia ? m.images : undefined,
                    imageNames: includeMedia ? m.imageNames : undefined,
                    attachments: includeMedia ? m.attachments : undefined,
                    voiceNoteUrl: includeMedia ? m.voiceNoteUrl : undefined,
                  };
                });
              })(),
              customSystemInstruction,
            }),
          });

          const contentType = response.headers.get("content-type") || "";
          const aiTimestamp = new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });

          let fullRaw = "";
          let parsedRich: RichContentPayload | undefined = undefined;
          let fullText = "";

          if (response.ok && contentType.includes("text/plain") && response.body) {
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let started = false;

            const pushStreamUpdate = () => {
              flushTimer = null;
              if (finished) return;
              const { text: visibleText, richContent } = splitStreamEnvelope(fullRaw);
              const nextGen: InFlightGeneration = {
                convId: targetConvId,
                assistantMessageId: assistantId,
                status: "streaming",
                streamingText: visibleText,
                richContent,
                startedAt: initialGen.startedAt,
              };
              inFlightRef.current = { ...inFlightRef.current, [targetConvId]: nextGen };
              setInFlightByConv((prev) => ({ ...prev, [targetConvId]: nextGen }));
            };

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              const chunk = decoder.decode(value, { stream: true });
              if (!chunk) continue;
              fullRaw += chunk;

              if (!started) {
                started = true;
                pushStreamUpdate();
              } else if (flushTimer === null) {
                flushTimer = setTimeout(pushStreamUpdate, 24);
              }
            }

            fullRaw += decoder.decode();
            clearFlush();
            const finalParsed = splitStreamEnvelope(fullRaw);
            fullText = finalParsed.text;
            parsedRich = finalParsed.richContent;
            if (!started || !fullText.trim()) {
              throw new Error("Unable to get a response right now.");
            }
          } else {
            const { data, rawText } = await readJsonResponse(response);
            if (!response.ok || !data?.text) {
              throw new Error(
                extractApiError(response, data, rawText, "Unable to get a response right now.")
              );
            }
            const finalParsed = splitStreamEnvelope(String(data.text));
            fullText = finalParsed.text;
            parsedRich = data.richContent || finalParsed.richContent;
          }

          finished = true;
          clearFlush();

          const finalMsg: ChatMessage = {
            id: assistantId,
            role: "assistant",
            content: fullText,
            timestamp: aiTimestamp,
            richContent: parsedRich,
          };

          upsertConversation(targetConvId, targetTitle, (prev) => [...prev, finalMsg], true);

          const nextFlight = { ...inFlightRef.current };
          delete nextFlight[targetConvId];
          inFlightRef.current = nextFlight;
          setInFlightByConv((prev) => {
            const copy = { ...prev };
            delete copy[targetConvId];
            return copy;
          });
        } catch (err: any) {
          finished = true;
          clearFlush();

          console.error("[Aetrix Chat] Request failed:", err);
          const safeErrorText = sanitizeUserError(
            err?.message,
            "Unable to generate a response right now. Please try again."
          );
          const errorMsg: ChatMessage = {
            id: `ai-err-${Date.now()}`,
            role: "assistant",
            content: safeErrorText,
            timestamp: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
            isError: true,
          };
          upsertConversation(targetConvId, targetTitle, (prev) => [...prev, errorMsg], true);

          const nextFlight = { ...inFlightRef.current };
          delete nextFlight[targetConvId];
          inFlightRef.current = nextFlight;
          setInFlightByConv((prev) => {
            const copy = { ...prev };
            delete copy[targetConvId];
            return copy;
          });
        }
      })();
    },
    [upsertConversation]
  );

  // Persistent, navigation-safe AI generation & live streaming engine
  const sendMessage = useCallback(
    async (payload: SendMessagePayload): Promise<boolean> => {
      const {
        text,
        images = [],
        imageNames = [],
        attachments = [],
        voiceNoteUrl,
        customSystemInstruction,
      } = payload;

      if (!text.trim() && images.length === 0 && attachments.length === 0 && !voiceNoteUrl) {
        return false;
      }

      let convId = activeConversationId;
      const existingConv = convId
        ? conversationsRef.current.find((c) => c.id === convId)
        : undefined;

      if (convId && inFlightRef.current[convId]) {
        const currStatus = inFlightRef.current[convId].status;
        if (currStatus === "loading" || currStatus === "streaming") {
          return false;
        }
      }

      let title = existingConv?.title || "New Chat";
      if (!convId) {
        convId = `conv-${Date.now()}`;
        if (text.trim()) {
          title = text.trim().slice(0, 38) + (text.trim().length > 38 ? "..." : "");
        } else if (imageNames[0]) {
          title = `Image: ${imageNames[0]}`;
        } else if (attachments[0]) {
          title = `File: ${attachments[0].name}`;
        } else {
          title = "Voice Note";
        }
        setActiveConversationId(convId);
      }

      const timestamp = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
        role: "user",
        content: text,
        timestamp,
        image: images[0],
        imageName: imageNames[0],
        images: images.length > 0 ? images : undefined,
        imageNames: imageNames.length > 0 ? imageNames : undefined,
        attachments: attachments.length > 0 ? attachments : undefined,
        voiceNoteUrl,
      };

      const historySnapshot = [...(existingConv?.messages || []), userMsg];
      setSelectedQuestionId(userMsg.id);
      isNearBottomRef.current = true;

      upsertConversation(convId, title, (prev) => [...prev, userMsg], true);
      startGenerationForHistory(convId, title, historySnapshot, customSystemInstruction);
      return true;
    },
    [activeConversationId, upsertConversation, startGenerationForHistory]
  );

  // Regenerate an assistant response using the conversation history up to its preceding user turn
  const regenerateMessage = useCallback(
    async (assistantMsgId: string): Promise<boolean> => {
      if (!activeConversationId) return false;
      const conv = conversationsRef.current.find((c) => c.id === activeConversationId);
      if (!conv) return false;
      if (inFlightRef.current[activeConversationId]) return false;

      const idx = conv.messages.findIndex((m) => m.id === assistantMsgId);
      if (idx <= 0) return false;
      const historyUpToPrompt = conv.messages.slice(0, idx);
      if (!historyUpToPrompt.some((m) => m.role === "user")) return false;

      isNearBottomRef.current = true;
      upsertConversation(conv.id, conv.title, () => historyUpToPrompt, true);
      startGenerationForHistory(conv.id, conv.title, historyUpToPrompt);
      return true;
    },
    [activeConversationId, upsertConversation, startGenerationForHistory]
  );

  // Edit a user message and regenerate a fresh answer from that exact point
  const editAndResendMessage = useCallback(
    async (userMsgId: string, nextContent: string): Promise<boolean> => {
      const trimmed = nextContent.trim();
      if (!trimmed || !activeConversationId) return false;
      const conv = conversationsRef.current.find((c) => c.id === activeConversationId);
      if (!conv) return false;
      if (inFlightRef.current[activeConversationId]) return false;

      const idx = conv.messages.findIndex((m) => m.id === userMsgId && m.role === "user");
      if (idx === -1) return false;

      const updatedUser: ChatMessage = { ...conv.messages[idx], content: trimmed };
      const truncated = [...conv.messages.slice(0, idx), updatedUser];
      isNearBottomRef.current = true;
      setSelectedQuestionId(updatedUser.id);
      upsertConversation(conv.id, conv.title, () => truncated, true);
      startGenerationForHistory(conv.id, conv.title, truncated);
      return true;
    },
    [activeConversationId, upsertConversation, startGenerationForHistory]
  );

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const activeGeneration = activeConversationId
    ? inFlightByConv[activeConversationId] || null
    : null;

  const isActiveConvBusy =
    activeGeneration?.status === "loading" || activeGeneration?.status === "streaming";

  const value = useMemo<ChatStoreValue>(
    () => ({
      conversations,
      activeConversationId,
      activeSessionTitle: activeConversation?.title || "New Chat",
      messages: activeConversation?.messages || [],
      inputText,
      setInputText,
      activeFeatureId,
      setActiveFeatureId,
      isSidebarOpen,
      setIsSidebarOpen,
      selectedQuestionId,
      setSelectedQuestionId,
      inFlightByConv,
      activeGeneration,
      isActiveConvBusy,
      sendMessage,
      regenerateMessage,
      editAndResendMessage,
      selectConversation,
      startNewChat,
      renameConversation,
      deleteConversation,
      clearAllConversations,
      updateMessageContent,
      saveScrollPosition,
      getScrollPosition,
      isNearBottomRef,
    }),
    [
      conversations,
      activeConversationId,
      activeConversation,
      inputText,
      setInputText,
      activeFeatureId,
      isSidebarOpen,
      selectedQuestionId,
      inFlightByConv,
      activeGeneration,
      isActiveConvBusy,
      sendMessage,
      regenerateMessage,
      editAndResendMessage,
      selectConversation,
      startNewChat,
      renameConversation,
      deleteConversation,
      clearAllConversations,
      updateMessageContent,
      saveScrollPosition,
      getScrollPosition,
    ]
  );

  return <ChatStoreContext.Provider value={value}>{children}</ChatStoreContext.Provider>;
}

export function useChatStore() {
  const ctx = useContext(ChatStoreContext);
  if (!ctx) {
    throw new Error("useChatStore must be used inside ChatStoreProvider");
  }
  return ctx;
}
