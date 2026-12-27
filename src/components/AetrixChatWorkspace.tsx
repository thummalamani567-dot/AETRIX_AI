import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import {
  SquarePen, Plus, Mic, ArrowUp, ArrowDown, X, Folder, BookOpen,
  Settings, LayoutGrid, Copy, Check, Pencil, Code2, Languages, PenLine, Lightbulb,
  ThumbsUp, ThumbsDown, Volume2, MessageSquare, MessageSquarePlus, ChevronRight,
  User, UserPlus, Info, LogOut, FileText, Trash2, Edit3, HelpCircle, Globe,
  CheckSquare, TextSelect
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { AetrixCloudAvatar, AetrixCloudMark } from "./AetrixCloudAvatar";
import BottomNav from "./BottomNav";
import { useChatStore } from "../context/ChatStoreContext";
import MarkdownRenderer from "./chat/MarkdownRenderer";
import RichContentBlocks from "./chat/RichContentBlocks";
import type { ChatMessage, ChatConversation } from "../types/chat";

interface AiFeatureChip {
  id: string;
  label: string;
  description: string;
  placeholder: string;
  instruction: string;
}

const HOME_AI_FEATURES: AiFeatureChip[] = [
  {
    id: "code",
    label: "Code Helper",
    description: "Write, fix & explain code",
    placeholder: "Paste code or describe what to build...",
    instruction: "Act as an expert software engineer. Return concise, clean, production-ready code with brief explanations.",
  },
  {
    id: "translate",
    label: "Translator",
    description: "Instant direct translation",
    placeholder: "Enter text and target language...",
    instruction: "Act as a fast translator. Return ONLY the direct translation without extra commentary or breakdowns.",
  },
  {
    id: "summarize",
    label: "Summarizer",
    description: "Clear key points & recap",
    placeholder: "Paste text or notes to summarize...",
    instruction: "Summarize clearly and concisely using short headings and crisp bullet points.",
  },
  {
    id: "study",
    label: "Study Tutor",
    description: "Simple step-by-step learning",
    placeholder: "What topic would you like to learn?",
    instruction: "Act as a friendly tutor. Explain concepts clearly with simple examples and keep it concise.",
  },
  {
    id: "write",
    label: "Writer",
    description: "Emails, essays & captions",
    placeholder: "What should I draft for you?",
    instruction: "Act as a sharp writer. Produce polished, natural, ready-to-use copy immediately.",
  },
  {
    id: "ideas",
    label: "Brainstorm",
    description: "Fast creative ideas & plans",
    placeholder: "Share your goal or topic...",
    instruction: "Provide crisp, high-impact ideas and actionable steps right away.",
  },
];

const THINKING_STEPS = ["Thinking", "Drafting answer", "Almost ready"];

type Message = ChatMessage;
type Conversation = ChatConversation;

function getWeekdayGreeting(): string {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return `Happy ${days[new Date().getDay()]}`;
}

export default function AetrixChatWorkspace({
  isActive = true,
  onLogout,
  userEmail,
  userName,
  userAvatar,
  onOpenFeatures,
  isLoggedIn,
  onOpenLogin,
  onOpenSignUp,
  savedInputText,
  onSaveInputText,
  onOpenProjects,
  onOpenApiHub,
  isAdmin = false,
  onOpenLibrary,
  onOpenCloud,
  onOpenProfile,
  onOpenSettings,
}: {
  isActive?: boolean;
  onLogout: () => void;
  userEmail: string;
  userName?: string;
  userAvatar?: string;
  onOpenFeatures?: () => void;
  isLoggedIn: boolean;
  onOpenLogin: () => void;
  onOpenSignUp: () => void;
  savedInputText: string;
  onSaveInputText: (text: string) => void;
  onOpenProjects?: () => void;
  onOpenApiHub?: () => void;
  isAdmin?: boolean;
  onOpenLibrary?: () => void;
  onOpenCloud?: () => void;
  onOpenProfile?: () => void;
  onOpenSettings?: () => void;
}) {
  // Persistent application-level chat store (survives navigation between Home, Cloud, Library)
  const {
    conversations,
    activeConversationId,
    activeSessionTitle,
    messages,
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
    sendMessage: sendStoreMessage,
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
  } = useChatStore();

  // Local transient UI state
  const [isAttachMenuOpen, setIsAttachMenuOpen] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);
  const [thinkingStep, setThinkingStep] = useState(0);
  const [toasts, setToasts] = useState<{ id: string; type: "success" | "info" | "error"; message: string }[]>([]);
  const [isSendPulsing, setIsSendPulsing] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [isTopMoreOpen, setIsTopMoreOpen] = useState(false);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isLoading = activeGeneration?.status === "loading";
  const streamingMessageId =
    activeGeneration?.status === "streaming" ? activeGeneration.assistantMessageId : null;
  const streamingText =
    activeGeneration?.status === "streaming" ? activeGeneration.streamingText : "";

  const activeFeature = HOME_AI_FEATURES.find((f) => f.id === activeFeatureId) || null;
  const userQuestions = useMemo(
    () => messages.filter((m) => m.role === "user"),
    [messages]
  );

  useEffect(() => {
    if (!isLoading) {
      setThinkingStep(0);
      return;
    }
    const timer = setInterval(() => {
      setThinkingStep((prev) => (prev + 1) % THINKING_STEPS.length);
    }, 1100);
    return () => clearInterval(timer);
  }, [isLoading]);

  // Message & conversation editing states
  const [selectedMsgForMenu, setSelectedMsgForMenu] = useState<Message | null>(null);
  const [isMessageMenuOpen, setIsMessageMenuOpen] = useState(false);
  const [contextMenuPos, setContextMenuPos] = useState<{ left: number; top: number } | null>(null);
  const [isEditingMsg, setIsEditingMsg] = useState(false);
  const [editingMsgContent, setEditingMsgContent] = useState("");
  const [inlineEditingMsgId, setInlineEditingMsgId] = useState<string | null>(null);
  const [inlineEditingText, setInlineEditingText] = useState("");
  const [editingComposerMsg, setEditingComposerMsg] = useState<{
    id: string;
    originalContent: string;
    draftBeforeEdit: string;
  } | null>(null);
  const [quotedContext, setQuotedContext] = useState<{
    messageId: string;
    text: string;
  } | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inlineEditRef = useRef<HTMLTextAreaElement>(null);
  const [isSelectTextOpen, setIsSelectTextOpen] = useState(false);
  const [selectTextMode, setSelectTextMode] = useState<"all" | "partial">("partial");
  const [selectableText, setSelectableText] = useState("");
  const selectableDivRef = useRef<HTMLDivElement>(null);

  const [selectedConvForMenu, setSelectedConvForMenu] = useState<Conversation | null>(null);
  const [isConvMenuOpen, setIsConvMenuOpen] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [renameTitle, setRenameTitle] = useState("");
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [convToDeleteId, setConvToDeleteId] = useState<string | null>(null);

  const messagePressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMessageLongPressedRef = useRef(false);
  const messageTouchStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const messageHasMovedRef = useRef(false);
  const messageMenuOpenedAtRef = useRef(0);
  const convPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isConvLongPressedRef = useRef(false);
  const convTouchStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const convHasMovedRef = useRef<boolean>(false);

  // Uploads state
  interface UploadedImage {
    id: string;
    dataUrl: string;
    name: string;
  }
  interface UploadingItem {
    id: string;
    name: string;
    progress: number;
  }
  interface UploadedAttachment {
    id: string;
    name: string;
    size: string;
    type: string;
    dataUrl: string;
  }

  const [selectedImages, setSelectedImages] = useState<UploadedImage[]>([]);
  const [uploadingImages, setUploadingImages] = useState<UploadingItem[]>([]);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [selectedAttachments, setSelectedAttachments] = useState<UploadedAttachment[]>([]);
  const [uploadingAttachments, setUploadingAttachments] = useState<UploadingItem[]>([]);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const messagesPaneRef = useRef<HTMLElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollKey = activeConversationId || "new";
  const lastRestoredKeyRef = useRef<string | null>(null);

  const recentToastRef = useRef<Map<string, number>>(new Map());

  const addToast = useCallback((message: string, type: "success" | "info" | "error" = "info") => {
    const clean = message.trim();
    if (!clean) return;
    const key = `${type}:${clean.toLowerCase()}`;
    const now = Date.now();
    const lastShown = recentToastRef.current.get(key) || 0;
    if (now - lastShown < 4000) return;
    recentToastRef.current.set(key, now);

    const id = `${now}-${Math.floor(Math.random() * 100000)}`;
    setToasts((prev) => {
      if (prev.some((t) => t.type === type && t.message === clean)) return prev;
      const next = [...prev, { id, type, message: clean }];
      return next.length > 2 ? next.slice(next.length - 2) : next;
    });
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    };
  }, []);

  // Keep parent savedInputText synced for compatibility without resetting store draft
  useEffect(() => {
    if (savedInputText && !inputText) {
      setInputText(savedInputText);
    }
  }, [savedInputText, inputText, setInputText]);

  // Auto-grow composer textarea smoothly across multiple lines like ChatGPT
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [inputText]);

  // Auto-grow and focus inline question editor when opened
  useEffect(() => {
    if (!inlineEditingMsgId) return;
    const el = inlineEditRef.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [inlineEditingMsgId]);

  useEffect(() => {
    const el = inlineEditRef.current;
    if (!el || !inlineEditingMsgId) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [inlineEditingText, inlineEditingMsgId]);

  // Auto-select all text when "Select All" modal opens for an AI response
  useEffect(() => {
    if (!isSelectTextOpen || selectTextMode !== "all") return;
    const timer = setTimeout(() => {
      const node = selectableDivRef.current;
      if (!node || typeof window === "undefined") return;
      try {
        const range = document.createRange();
        range.selectNodeContents(node);
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
      } catch {
        // Ignore selection API errors in restricted WebViews
      }
    }, 80);
    return () => clearTimeout(timer);
  }, [isSelectTextOpen, selectTextMode, selectableText]);

  // Close contextual menu on Escape key
  useEffect(() => {
    if (!isMessageMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMessageMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMessageMenuOpen]);

  // Track user scroll position per conversation without triggering excessive re-renders
  const handleMessagesScroll = useCallback(() => {
    if (messagePressTimerRef.current) {
      clearTimeout(messagePressTimerRef.current);
      messagePressTimerRef.current = null;
    }
    setIsMessageMenuOpen((prev) => (prev ? false : prev));
    const el = messagesPaneRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    saveScrollPosition(scrollKey, el.scrollTop);
    const nearBottom = distanceFromBottom < 140;
    isNearBottomRef.current = nearBottom;
    setShowScrollToBottom((prev) => {
      const next = distanceFromBottom > 180;
      return prev === next ? prev : next;
    });
  }, [scrollKey, saveScrollPosition, isNearBottomRef]);

  // Restore exact scroll position when returning to Home from another tab or switching conversations
  useEffect(() => {
    if (!isActive) return;
    const el = messagesPaneRef.current;
    if (!el) return;
    const savedTop = getScrollPosition(scrollKey);
    if (lastRestoredKeyRef.current !== scrollKey || savedTop !== undefined) {
      lastRestoredKeyRef.current = scrollKey;
      requestAnimationFrame(() => {
        const pane = messagesPaneRef.current;
        if (!pane) return;
        if (savedTop !== undefined) {
          pane.scrollTop = savedTop;
          const dist = pane.scrollHeight - pane.scrollTop - pane.clientHeight;
          isNearBottomRef.current = dist < 140;
          setShowScrollToBottom(dist > 180);
        } else if (messages.length > 0) {
          pane.scrollTop = pane.scrollHeight;
          isNearBottomRef.current = true;
          setShowScrollToBottom(false);
        } else {
          pane.scrollTop = 0;
          isNearBottomRef.current = true;
          setShowScrollToBottom(false);
        }
      });
    }
  }, [isActive, scrollKey, getScrollPosition, isNearBottomRef]);

  // Smart auto-scroll: follow new messages/streaming ONLY when the user is near the bottom
  useEffect(() => {
    if (!isActive) return;
    const el = messagesPaneRef.current;
    if (!el || !isNearBottomRef.current) return;
    const isStreamingActive = activeGeneration?.status === "streaming";
    el.scrollTo({
      top: el.scrollHeight,
      behavior: isStreamingActive ? "auto" : "smooth",
    });
    saveScrollPosition(scrollKey, el.scrollHeight);
  }, [isActive, messages.length, isLoading, streamingText, activeGeneration?.status, scrollKey, saveScrollPosition, isNearBottomRef]);

  const scrollToLatest = useCallback(() => {
    const el = messagesPaneRef.current;
    if (!el) return;
    isNearBottomRef.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setShowScrollToBottom(false);
  }, [isNearBottomRef]);

  const jumpToQuestion = useCallback(
    (msgId: string) => {
      setSelectedQuestionId(msgId);
      setHighlightedMsgId(msgId);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => {
        setHighlightedMsgId((curr) => (curr === msgId ? null : curr));
      }, 1800);

      if (typeof window !== "undefined" && window.innerWidth < 768) {
        setIsSidebarOpen(false);
      }

      requestAnimationFrame(() => {
        const target = document.getElementById(`message-container-${msgId}`);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
          isNearBottomRef.current = false;
        }
      });
    },
    [setSelectedQuestionId, setIsSidebarOpen, isNearBottomRef]
  );

  const handleInputChange = (text: string) => {
    setInputText(text);
    onSaveInputText(text);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // File & Image Uploads
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    (Array.from(files) as File[]).forEach((file) => {
      if (!validTypes.includes(file.type)) {
        addToast(`Unsupported image format: ${file.name}`, "error");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        addToast(`Image too large: ${file.name} (max 10 MB)`, "error");
        return;
      }
      const uploadId = `img-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
      setUploadingImages((prev) => [...prev, { id: uploadId, name: file.name, progress: 15 }]);
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64Data = event.target?.result as string;
        if (base64Data) {
          setUploadingImages((prev) => prev.filter((item) => item.id !== uploadId));
          setSelectedImages((prev) => [...prev, { id: uploadId, dataUrl: base64Data, name: file.name }]);
        }
      };
      reader.onerror = () => {
        setUploadingImages((prev) => prev.filter((item) => item.id !== uploadId));
        addToast(`Failed to read ${file.name}`, "error");
      };
      reader.readAsDataURL(file);
    });
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const handleAttachmentSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    (Array.from(files) as File[]).forEach((file) => {
      if (file.size > 25 * 1024 * 1024) {
        addToast(`File too large: ${file.name} (max 25 MB)`, "error");
        return;
      }
      const uploadId = `att-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
      setUploadingAttachments((prev) => [...prev, { id: uploadId, name: file.name, progress: 20 }]);
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64Data = event.target?.result as string;
        if (base64Data) {
          setUploadingAttachments((prev) => prev.filter((item) => item.id !== uploadId));
          setSelectedAttachments((prev) => [
            ...prev,
            {
              id: uploadId,
              name: file.name,
              size: formatFileSize(file.size),
              type: file.type || "application/octet-stream",
              dataUrl: base64Data,
            },
          ]);
        }
      };
      reader.onerror = () => {
        setUploadingAttachments((prev) => prev.filter((item) => item.id !== uploadId));
        addToast(`Failed to read ${file.name}`, "error");
      };
      reader.readAsDataURL(file);
    });
    if (attachmentInputRef.current) attachmentInputRef.current.value = "";
  };

  // Voice recording
  const startVoiceRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        addToast("Voice recording is not supported on this browser.", "error");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setRecordedAudioUrl(null);
      audioChunksRef.current = [];

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result) setRecordedAudioUrl(reader.result as string);
        };
        reader.readAsDataURL(audioBlob);
        stream.getTracks().forEach((t) => t.stop());
      };

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";
        recognition.onresult = (event: any) => {
          let transcript = "";
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              transcript += event.results[i][0].transcript;
            }
          }
          if (transcript.trim()) {
            const current = inputText.trim();
            const merged = current ? `${current} ${transcript.trim()}` : transcript.trim();
            setInputText(merged);
            onSaveInputText(merged);
          }
        };
        recognitionRef.current = recognition;
        recognition.start();
      }

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch {
      addToast("Microphone permission denied or unavailable.", "error");
    }
  };

  const stopVoiceRecording = () => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try { mediaRecorderRef.current.stop(); } catch {}
    }
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setIsRecording(false);
  };

  const toggleVoiceRecording = () => {
    if (isRecording) stopVoiceRecording();
    else startVoiceRecording();
  };

  // Delegate send & streaming to persistent app-level ChatStoreContext
  const handleSend = async (overridePrompt?: string) => {
    const rawText = overridePrompt !== undefined ? overridePrompt : inputText;
    const hasMedia =
      selectedImages.length > 0 || selectedAttachments.length > 0 || Boolean(recordedAudioUrl);

    if (!rawText.trim() && !hasMedia && !quotedContext) {
      return;
    }
    if (isActiveConvBusy) {
      addToast("Waiting for current reply to finish...", "info");
      return;
    }

    // Confirming an Edit Message loaded in the composer
    if (editingComposerMsg && overridePrompt === undefined) {
      const updatedText = rawText.trim();
      if (!updatedText) return;
      const targetMsgId = editingComposerMsg.id;
      setEditingComposerMsg(null);
      setInputText("");
      onSaveInputText("");
      setIsSendPulsing(true);
      setTimeout(() => setIsSendPulsing(false), 450);
      await editAndResendMessage(targetMsgId, updatedText);
      return;
    }

    setIsSendPulsing(true);
    setTimeout(() => setIsSendPulsing(false), 450);
    setIsAttachMenuOpen(false);

    let textToSend = rawText;
    if (quotedContext && overridePrompt === undefined) {
      const quotedSnippet = quotedContext.text.slice(0, 4000);
      const indentedQuote = quotedSnippet
        .split("\n")
        .map((line) => `> ${line}`)
        .join("\n");
      textToSend = rawText.trim()
        ? `Regarding this response:\n\n${indentedQuote}\n\n${rawText.trim()}`
        : `Please explain and expand on this:\n\n${indentedQuote}`;
      setQuotedContext(null);
    }

    const userImages = selectedImages.map((img) => img.dataUrl);
    const userImageNames = selectedImages.map((img) => img.name);
    const userAttachments = selectedAttachments;
    const userVoiceNote = recordedAudioUrl || undefined;

    setInputText("");
    onSaveInputText("");
    setSelectedImages([]);
    setSelectedAttachments([]);
    setRecordedAudioUrl(null);
    setShowScrollToBottom(false);

    await sendStoreMessage({
      text: textToSend,
      images: userImages,
      imageNames: userImageNames,
      attachments: userAttachments,
      voiceNoteUrl: userVoiceNote,
      customSystemInstruction: activeFeature?.instruction,
    });
  };

  // Long press & contextual menu positioning (ChatGPT Android-style)
  const closeMessageContextMenu = useCallback(() => {
    setIsMessageMenuOpen(false);
  }, []);

  const openMessageContextMenu = useCallback(
    (msg: Message, anchorX: number, anchorY: number, el?: HTMLElement | null) => {
      if (msg.role !== "user") return;
      const now = Date.now();
      if (now - messageMenuOpenedAtRef.current < 350) return;
      messageMenuOpenedAtRef.current = now;

      const menuWidth = 224;
      const estimatedMenuHeight = 158;
      const vw = typeof window !== "undefined" ? window.visualViewport?.width || window.innerWidth : 390;
      const vh = typeof window !== "undefined" ? window.visualViewport?.height || window.innerHeight : 800;
      const safeBottomLimit = vh - 108; // Keep clear of composer & keyboard
      const safeTopLimit = 68; // Keep clear of top bar

      let left = anchorX - menuWidth / 2;
      let top = anchorY + 10;

      if (el) {
        const rect = el.getBoundingClientRect();
        left = msg.role === "user" ? rect.right - menuWidth : rect.left;
        // Prefer directly below the message if space permits, otherwise flip above
        if (rect.bottom + estimatedMenuHeight + 8 <= safeBottomLimit) {
          top = rect.bottom + 8;
        } else if (rect.top - estimatedMenuHeight - 8 >= safeTopLimit) {
          top = rect.top - estimatedMenuHeight - 8;
        } else {
          top = Math.max(safeTopLimit, safeBottomLimit - estimatedMenuHeight);
        }
      } else if (top + estimatedMenuHeight > safeBottomLimit) {
        top = Math.max(safeTopLimit, anchorY - estimatedMenuHeight - 10);
      }

      left = Math.max(12, Math.min(left, vw - menuWidth - 12));
      top = Math.max(safeTopLimit, Math.min(top, Math.max(safeTopLimit, safeBottomLimit - estimatedMenuHeight)));

      try {
        window.getSelection()?.removeAllRanges();
        navigator.vibrate?.(16);
      } catch {
        // Ignore selection or vibrate unavailability
      }

      setContextMenuPos({ left, top });
      setSelectedMsgForMenu(msg);
      setIsMessageMenuOpen(true);
    },
    []
  );

  const handleMessageTouchStart = (e: React.TouchEvent<HTMLDivElement>, msg: Message) => {
    if (msg.role !== "user") return;
    // Do not hijack active text selection handles
    const currentSel = typeof window !== "undefined" ? window.getSelection()?.toString() : "";
    if (currentSel && currentSel.trim().length > 0) return;

    const touch = e.touches[0];
    if (!touch) return;
    isMessageLongPressedRef.current = false;
    messageHasMovedRef.current = false;
    messageTouchStartPosRef.current = { x: touch.clientX, y: touch.clientY };
    const targetEl = e.currentTarget;

    if (messagePressTimerRef.current) clearTimeout(messagePressTimerRef.current);
    messagePressTimerRef.current = setTimeout(() => {
      if (messageHasMovedRef.current) return;
      isMessageLongPressedRef.current = true;
      openMessageContextMenu(msg, touch.clientX, touch.clientY, targetEl);
    }, 500);
  };

  const handleMessageTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = messageTouchStartPosRef.current;
    const touch = e.touches[0];
    if (!start || !touch) return;
    if (Math.abs(touch.clientX - start.x) > 8 || Math.abs(touch.clientY - start.y) > 8) {
      messageHasMovedRef.current = true;
      if (messagePressTimerRef.current) {
        clearTimeout(messagePressTimerRef.current);
        messagePressTimerRef.current = null;
      }
    }
  };

  const handleMessageTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (messagePressTimerRef.current) {
      clearTimeout(messagePressTimerRef.current);
      messagePressTimerRef.current = null;
    }
    messageTouchStartPosRef.current = null;
    if (isMessageLongPressedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      isMessageLongPressedRef.current = false;
    }
  };

  const cancelMessagePress = () => {
    messageHasMovedRef.current = true;
    messageTouchStartPosRef.current = null;
    if (messagePressTimerRef.current) {
      clearTimeout(messagePressTimerRef.current);
      messagePressTimerRef.current = null;
    }
  };

  const loadMessageIntoComposer = (msg: Message) => {
    if (msg.role !== "user") return;
    if (isActiveConvBusy) {
      addToast("Wait for the current response to finish before editing.", "info");
      return;
    }
    setQuotedContext(null);
    setEditingComposerMsg((prev) => ({
      id: msg.id,
      originalContent: msg.content,
      draftBeforeEdit: prev ? prev.draftBeforeEdit : inputText,
    }));
    setInputText(msg.content);
    onSaveInputText(msg.content);
    setTimeout(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
    }, 60);
  };

  const handleCancelComposerEdit = () => {
    if (!editingComposerMsg) return;
    const restoredDraft = editingComposerMsg.draftBeforeEdit || "";
    setEditingComposerMsg(null);
    setInputText(restoredDraft);
    onSaveInputText(restoredDraft);
  };

  const handleAskAetrixWithContext = (msg: Message) => {
    setEditingComposerMsg(null);
    startNewChat();
    setQuotedContext({
      messageId: msg.id,
      text: msg.content,
    });
    setInputText("");
    onSaveInputText("");
    addToast("Added response as context in new chat", "info");
    setTimeout(() => {
      inputRef.current?.focus();
    }, 80);
  };

  const handleConvPressStart = (e: React.MouseEvent | React.TouchEvent, conv: Conversation) => {
    isConvLongPressedRef.current = false;
    convHasMovedRef.current = false;
    if ("touches" in e && e.touches.length > 0) {
      convTouchStartPosRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    } else if ("clientX" in e) {
      convTouchStartPosRef.current = { x: e.clientX, y: e.clientY };
    }
    if (convPressTimerRef.current) clearTimeout(convPressTimerRef.current);
    convPressTimerRef.current = setTimeout(() => {
      isConvLongPressedRef.current = true;
      setSelectedConvForMenu(conv);
      setIsConvMenuOpen(true);
    }, 550);
  };
  const handleConvPressMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!convTouchStartPosRef.current) return;
    const cx = "touches" in e && e.touches.length > 0 ? e.touches[0].clientX : "clientX" in e ? e.clientX : 0;
    const cy = "touches" in e && e.touches.length > 0 ? e.touches[0].clientY : "clientY" in e ? e.clientY : 0;
    if (Math.abs(cx - convTouchStartPosRef.current.x) > 8 || Math.abs(cy - convTouchStartPosRef.current.y) > 8) {
      convHasMovedRef.current = true;
      if (convPressTimerRef.current) clearTimeout(convPressTimerRef.current);
    }
  };
  const cancelConvPress = () => {
    if (convPressTimerRef.current) clearTimeout(convPressTimerRef.current);
  };

  const loadRecentChat = (convId: string) => {
    selectConversation(convId);
    setIsSidebarOpen(false);
  };

  const handleDeleteConversation = (convId: string) => {
    deleteConversation(convId);
    addToast("Chat deleted", "info");
  };

  const handleRenameSave = () => {
    if (!selectedConvForMenu || !renameTitle.trim()) return;
    renameConversation(selectedConvForMenu.id, renameTitle);
    setIsRenameOpen(false);
    setSelectedConvForMenu(null);
    addToast("Chat renamed", "success");
  };

  const handleSaveEditMessage = () => {
    if (!selectedMsgForMenu) return;
    updateMessageContent(selectedMsgForMenu.id, editingMsgContent);
    setIsEditingMsg(false);
    setSelectedMsgForMenu(null);
    addToast("Message updated", "success");
  };

  const handleSaveAndResendMessage = () => {
    if (!selectedMsgForMenu || selectedMsgForMenu.role !== "user") return;
    const msgId = selectedMsgForMenu.id;
    const nextText = editingMsgContent.trim();
    if (!nextText) return;
    setIsEditingMsg(false);
    setSelectedMsgForMenu(null);
    void editAndResendMessage(msgId, nextText);
  };

  const handleClearAllChats = () => {
    clearAllConversations();
    setShowClearAllConfirm(false);
    addToast("All chats cleared", "success");
  };

  const resetToEmptyState = () => {
    startNewChat();
  };

  const copyToClipboard = (text: string, msgId?: string) => {
    const finish = () => {
      if (msgId) {
        setCopiedMsgId(msgId);
        if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = setTimeout(() => setCopiedMsgId(null), 1600);
      }
      addToast("Copied", "success");
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard
        .writeText(text)
        .then(finish)
        .catch(() => {
          try {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
            finish();
          } catch {
            addToast("Could not copy text", "error");
          }
        });
    } else {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        finish();
      } catch {
        addToast("Could not copy text", "error");
      }
    }
  };

  const handleStartInlineEdit = (msg: Message) => {
    setInlineEditingMsgId(msg.id);
    setInlineEditingText(msg.content);
  };

  const handleCancelInlineEdit = () => {
    setInlineEditingMsgId(null);
    setInlineEditingText("");
  };

  const handleSubmitInlineEdit = async (msgId: string) => {
    const next = inlineEditingText.trim();
    if (!next || isActiveConvBusy) return;
    setInlineEditingMsgId(null);
    setInlineEditingText("");
    await editAndResendMessage(msgId, next);
  };

  const speakText = (text: string) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const clean = text.replace(/[*#`]/g, "");
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(clean));
    } else {
      addToast("Voice playback is not supported on this device.", "error");
    }
  };

  // Dark-theme markdown renderer (ChatGPT-style full-width text + card containers for code/diagrams/tables)
  const parseInline = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-semibold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={i}
            className="bg-[#1C2027] text-[#AAC7FF] border border-[#31353D]/70 px-1.5 py-0.5 rounded-md font-mono text-[13.5px] sm:text-[14px]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  const renderMarkdown = (text: string) => {
    const lines = text.split("\n");
    const elements: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Fenced code blocks / ASCII diagrams / flowcharts — rendered as full-width cards
      if (line.trim().startsWith("```")) {
        const lang = line.trim().slice(3).trim();
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          codeLines.push(lines[i]);
          i++;
        }
        const codeText = codeLines.join("\n");
        const looksLikeDiagram =
          !lang &&
          /[│├└┌┐┘─▼▲►◄→←↓↑+\-|>]{3,}|-->|->|\[[^\]]+\]/.test(codeText);
        const blockLabel = lang || (looksLikeDiagram ? "flowchart" : "code");

        elements.push(
          <div
            key={`code-${i}`}
            className="-mx-4 sm:-mx-6 my-3.5 bg-[#0B0E15] border-y border-[#31353D]/45 overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 sm:px-6 py-2 bg-[#141821]">
              <span className="text-[11.5px] font-mono uppercase tracking-wider text-[#9BA3B4] font-medium">
                {blockLabel}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  copyToClipboard(codeText);
                }}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#C0C6D6] hover:text-white transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
            </div>
            <pre className="px-4 sm:px-6 py-3.5 overflow-x-auto text-[13.5px] sm:text-[14px] leading-[1.6] font-mono text-[#E8EAF2] select-text">
              <code>{codeText}</code>
            </pre>
          </div>
        );
        i++;
        continue;
      }

      // Markdown tables — rendered as full-width cards
      if (
        line.trim().startsWith("|") &&
        line.trim().endsWith("|") &&
        i + 1 < lines.length &&
        /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())
      ) {
        const headerCells = line
          .trim()
          .slice(1, -1)
          .split("|")
          .map((c) => c.trim());
        i += 2; // skip header + separator
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith("|") && lines[i].trim().endsWith("|")) {
          rows.push(
            lines[i]
              .trim()
              .slice(1, -1)
              .split("|")
              .map((c) => c.trim())
          );
          i++;
        }
        elements.push(
          <div
            key={`table-${i}`}
            className="-mx-4 sm:-mx-6 px-4 sm:px-6 my-3.5 overflow-x-auto border-y border-[#31353D]/45 bg-[#0D1119]/60"
          >
            <table className="w-full text-left text-[14px] sm:text-[14.5px] border-collapse">
              <thead className="text-white border-b border-[#31353D]/80">
                <tr>
                  {headerCells.map((cell, ci) => (
                    <th
                      key={ci}
                      className="pr-5 py-3 font-semibold whitespace-nowrap"
                    >
                      {parseInline(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#31353D]/50">
                {rows.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci} className="pr-5 py-3 text-[#D2D6E2] align-top leading-relaxed">
                        {parseInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      if (line.startsWith("### ")) {
        elements.push(
          <h3 key={i} className="text-white text-[16.5px] sm:text-[17.5px] font-semibold mt-5 first:mt-0 mb-1.5 font-display tracking-tight">
            {parseInline(line.substring(4))}
          </h3>
        );
      } else if (line.startsWith("## ")) {
        elements.push(
          <h2 key={i} className="text-white text-[18.5px] sm:text-[19.5px] font-semibold mt-6 first:mt-0 mb-2 border-b border-[#31353D]/80 pb-1.5 font-display tracking-tight">
            {parseInline(line.substring(3))}
          </h2>
        );
      } else if (line.startsWith("# ")) {
        elements.push(
          <h1 key={i} className="text-white text-[20px] sm:text-[22px] font-semibold mt-6 first:mt-0 mb-2 font-display tracking-tight">
            {parseInline(line.substring(2))}
          </h1>
        );
      } else if (line.trim().startsWith("* ") || line.trim().startsWith("- ")) {
        elements.push(
          <div key={i} className="flex items-start gap-2.5 my-1.5 first:mt-0 pl-1 text-[#E8EAF2] text-[15.5px] sm:text-[16px] leading-[1.7]">
            <span className="text-[#0A84FF] mt-1 shrink-0 font-bold text-[15px]">•</span>
            <span className="flex-1 min-w-0">{parseInline(line.trim().substring(2))}</span>
          </div>
        );
      } else if (/^\d+\.\s/.test(line.trim())) {
        const num = line.trim().match(/^\d+/)?.[0];
        const rest = line.trim().replace(/^\d+\.\s/, "");
        elements.push(
          <div key={i} className="flex items-start gap-2.5 my-1.5 first:mt-0 pl-1 text-[#E8EAF2] text-[15.5px] sm:text-[16px] leading-[1.7]">
            <span className="text-[#0A84FF] font-semibold text-[14.5px] mt-0.5 tabular-nums shrink-0">{num}.</span>
            <span className="flex-1 min-w-0">{parseInline(rest)}</span>
          </div>
        );
      } else if (line.trim() === "") {
        elements.push(<div key={i} className="h-2 first:hidden" />);
      } else {
        elements.push(
          <p key={i} className="text-[#E8EAF2] text-[15.5px] sm:text-[16px] leading-[1.7] my-1 first:mt-0 font-sans select-text whitespace-pre-wrap">
            {parseInline(line)}
          </p>
        );
      }
      i++;
    }

    return elements;
  };

  const hasComposerContent =
    Boolean(inputText.trim()) ||
    Boolean(quotedContext) ||
    selectedImages.length > 0 ||
    selectedAttachments.length > 0 ||
    Boolean(recordedAudioUrl);

  const filteredConversations = conversations;

  return (
    <div
      className="fixed inset-0 w-full h-[100dvh] max-h-[100dvh] bg-white dark:bg-[#10131B] text-[#181C23] dark:text-[#E0E2ED] flex flex-col overflow-hidden transition-colors duration-200 font-sans"
      id="aetrix-full-workspace"
    >
      {/* Inline subtle error/info toast */}
      <div className="fixed top-16 right-4 z-[60] flex flex-col gap-2 pointer-events-none" id="workspace-toasts">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-3.5 py-2 rounded-2xl border text-xs font-medium shadow-md backdrop-blur-md animate-slide-in ${
              t.type === "error"
                ? "bg-rose-50/95 dark:bg-rose-950/90 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200"
                : t.type === "success"
                ? "bg-white/95 dark:bg-[#1C2027]/95 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                : "bg-white/95 dark:bg-[#1C2027]/95 border-[#E0E2ED] dark:border-[#31353D] text-[#181C23] dark:text-[#E0E2ED]"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>

      {/* Sidebar Drawer (slide-over on mobile & desktop so Home stays airy & faithful to mockup) */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-[#10131B]/40 backdrop-blur-xs z-40"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
              className="fixed inset-y-0 left-0 z-50 w-[290px] max-w-[85vw] bg-white dark:bg-[#181C23] border-r border-[#E0E2ED] dark:border-[#31353D] flex flex-col justify-between shadow-[0_12px_40px_rgba(16,19,27,0.18)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.5)]"
              id="aetrix-sidebar"
            >
              <div className="p-4 flex flex-col gap-3 flex-1 min-h-0">
                {/* Drawer Header: Logo + Name + Round Profile Symbol */}
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AetrixCloudMark className="w-7 h-7 shrink-0" variant="blue" />
                    <span className="font-display text-base text-[#E0E2ED] tracking-tight truncate">
                      Aetrix <span className="text-[#0A84FF]">AI</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setIsSidebarOpen(false);
                        if (isLoggedIn) onOpenProfile?.();
                        else onOpenLogin();
                      }}
                      aria-label={isLoggedIn ? "Open profile" : "Log in"}
                      title={isLoggedIn ? userName || "Profile" : "Log in"}
                      id="sidebar-profile-avatar-btn"
                      className="w-9 h-9 rounded-full overflow-hidden border border-[#31353D] hover:border-[#0A84FF] bg-[#1C2027] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      {isLoggedIn && userAvatar ? (
                        <img
                          src={userAvatar}
                          alt={userName || "Profile"}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : isLoggedIn ? (
                        <span className="text-[11px] font-semibold text-[#0A84FF]">
                          {(userName || "AE").slice(0, 2).toUpperCase()}
                        </span>
                      ) : (
                        <User className="w-4 h-4 text-[#C0C6D6]" />
                      )}
                    </button>
                  </div>
                </div>

                {/* New Chat CTA */}
                <button
                  type="button"
                  onClick={resetToEmptyState}
                  className="w-full h-10 rounded-full bg-[#0A84FF] hover:bg-[#0073E0] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  id="sidebar-new-chat-btn"
                >
                  <SquarePen className="w-3.5 h-3.5" />
                  <span>New Chat</span>
                </button>

                {/* Primary Navigation: AI Features & Projects */}
                <div className="flex flex-col gap-0.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => { setIsSidebarOpen(false); onOpenFeatures?.(); }}
                    className="flex items-center gap-3 px-3 h-10 rounded-xl text-xs font-medium text-[#E0E2ED] hover:bg-[#262A32] transition-colors cursor-pointer text-left"
                    id="sidebar-ai-features-btn"
                  >
                    <LayoutGrid className="w-4 h-4 text-[#0A84FF]" />
                    <span>AI Features</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsSidebarOpen(false); onOpenProjects?.(); }}
                    className="flex items-center gap-3 px-3 h-10 rounded-xl text-xs font-medium text-[#E0E2ED] hover:bg-[#262A32] transition-colors cursor-pointer text-left"
                    id="sidebar-projects-btn"
                  >
                    <Folder className="w-4 h-4 text-[#0A84FF]" />
                    <span>Projects</span>
                  </button>
                  {isAdmin && onOpenApiHub && (
                    <button
                      type="button"
                      onClick={() => { setIsSidebarOpen(false); onOpenApiHub(); }}
                      className="flex items-center gap-3 px-3 h-10 rounded-xl text-xs font-medium text-[#E0E2ED] hover:bg-[#262A32] transition-colors cursor-pointer text-left"
                      id="sidebar-api-hub-btn"
                    >
                      <Globe className="w-4 h-4 text-[#0A84FF]" />
                      <span>API Hub (Admin)</span>
                    </button>
                  )}
                </div>

                <div className="h-px bg-[#31353D]" />

                {/* History / Recent Chats */}
                <div className="flex flex-col flex-1 min-h-0">
                  <div className="flex items-center justify-between px-2 mb-1.5">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-[#8B91A0]">
                      History
                    </span>
                    {conversations.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowClearAllConfirm(true)}
                        className="text-[11px] text-[#8B91A0] hover:text-rose-400 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="flex-1 overflow-y-auto flex flex-col gap-1 pr-1">
                    {filteredConversations.length === 0 ? (
                      <p className="text-xs text-[#8B91A0] text-center py-6 px-3">
                        Your chat history will appear here.
                      </p>
                    ) : (
                      filteredConversations.map((conv) => {
                        const isActiveConv = activeConversationId === conv.id;
                        const isGeneratingBg = Boolean(inFlightByConv[conv.id]);
                        return (
                          <div
                            key={conv.id}
                            onMouseDown={(e) => handleConvPressStart(e, conv)}
                            onMouseUp={cancelConvPress}
                            onMouseLeave={cancelConvPress}
                            onTouchStart={(e) => handleConvPressStart(e, conv)}
                            onTouchMove={handleConvPressMove}
                            onTouchEnd={cancelConvPress}
                            onClick={(e) => {
                              if (convHasMovedRef.current || isConvLongPressedRef.current) {
                                e.preventDefault();
                                return;
                              }
                              loadRecentChat(conv.id);
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setSelectedConvForMenu(conv);
                              setIsConvMenuOpen(true);
                            }}
                            className={`group flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer transition-colors ${
                              isActiveConv
                                ? "bg-[#264778]/60 text-[#AAC7FF] font-medium"
                                : "text-[#C0C6D6] hover:bg-[#262A32] hover:text-white"
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1 pr-2">
                              {isGeneratingBg && (
                                <span
                                  className="w-2 h-2 rounded-full bg-[#0A84FF] animate-pulse shrink-0"
                                  title="Generating response"
                                />
                              )}
                              <span className="truncate">{conv.title}</span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConvToDeleteId(conv.id);
                                setIsDeleteConfirmOpen(true);
                              }}
                              className="opacity-0 group-hover:opacity-100 p-1 text-[#8B91A0] hover:text-rose-400 cursor-pointer"
                              aria-label="Delete chat"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Home Content Area — full-screen seamless dark canvas */}
      <div className="flex-1 flex flex-col min-h-0 w-full relative overflow-hidden bg-[#10131B]">
        {/* Soft atmospheric blue glow ONLY mounted on empty greeting screen */}
        {messages.length === 0 && !activeGeneration && (
          <div className="absolute inset-x-0 top-0 h-[65%] pointer-events-none z-0 aetrix-sky-bloom" />
        )}

        {/* Soft top scroll fade scrim during active chat (matches ChatGPT floating top edge) */}
        {(messages.length > 0 || activeGeneration) && (
          <div
            className="absolute inset-x-0 top-0 h-20 pointer-events-none z-20"
            style={{
              background:
                "linear-gradient(to bottom, #10131B 0%, rgba(16,19,27,0.72) 52%, rgba(16,19,27,0) 100%)",
            }}
          />
        )}

        {/* Floating ChatGPT-style Top Controls — Frosted circle (2-line menu) left, frosted pill (Compose + More) right */}
        <header
          id="home-top-toolbar"
          className="absolute top-2.5 inset-x-3 flex items-center justify-between bg-transparent z-30 pointer-events-none"
        >
          <button
            type="button"
            onClick={() => {
              setIsTopMoreOpen(false);
              setIsSidebarOpen(true);
            }}
            aria-label="Open menu"
            id="home-menu-btn"
            className="pointer-events-auto inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#242832]/82 hover:bg-[#2E3340]/90 backdrop-blur-md border border-white/12 text-white shadow-[0_6px_20px_rgba(0,0,0,0.42)] active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-[22px] h-[22px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="5" y1="9" x2="19" y2="9" />
              <line x1="5" y1="15" x2="13.5" y2="15" />
            </svg>
          </button>

          <div className="pointer-events-auto relative flex items-center h-12 rounded-full bg-[#242832]/82 backdrop-blur-md border border-white/12 shadow-[0_6px_20px_rgba(0,0,0,0.42)] px-1 gap-0.5">
            <button
              type="button"
              onClick={() => {
                setIsTopMoreOpen(false);
                resetToEmptyState();
              }}
              aria-label="New chat"
              title="New chat"
              id="home-new-chat-btn"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-transparent border-0 text-white hover:bg-white/10 active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] cursor-pointer"
            >
              <SquarePen className="w-[21px] h-[21px]" strokeWidth={2.05} />
            </button>

            <button
              type="button"
              onClick={() => setIsTopMoreOpen((prev) => !prev)}
              aria-label="Chat questions"
              title="Chat questions"
              aria-expanded={isTopMoreOpen}
              id="home-questions-btn"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-transparent border-0 text-white hover:bg-white/10 active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] cursor-pointer"
            >
              <HelpCircle className="w-[20px] h-[20px]" strokeWidth={2.05} />
            </button>

            <AnimatePresence>
              {isTopMoreOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setIsTopMoreOpen(false)}
                    aria-hidden="true"
                  />
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.96 }}
                    transition={{ duration: 0.14 }}
                    id="home-questions-menu"
                    className="absolute right-0 top-14 w-72 max-w-[82vw] max-h-[60dvh] flex flex-col rounded-2xl bg-[#1C2027]/95 backdrop-blur-xl border border-[#31353D] shadow-[0_12px_36px_rgba(0,0,0,0.55)] overflow-hidden z-40"
                  >
                    <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#31353D]/80 shrink-0">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9BA3B4]">
                        Chat Questions ({userQuestions.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsTopMoreOpen(false)}
                        aria-label="Close questions"
                        className="w-6 h-6 rounded-full hover:bg-white/10 text-[#9BA3B4] hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
                      {userQuestions.length === 0 ? (
                        <p className="px-3 py-4 text-center text-xs text-[#8B91A0]">
                          No questions in this chat yet.
                        </p>
                      ) : (
                        userQuestions.map((q, idx) => {
                          const isSelectedQ = selectedQuestionId === q.id;
                          const label = (q.content || "Attachment").trim();
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => {
                                setIsTopMoreOpen(false);
                                jumpToQuestion(q.id);
                              }}
                              className={`w-full flex items-start gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                                isSelectedQ
                                  ? "bg-[#0A84FF]/15 text-[#AAC7FF] font-medium"
                                  : "bg-transparent text-[#E0E2ED] hover:bg-white/10 hover:text-white"
                              }`}
                            >
                              <span className="text-[11px] font-semibold text-[#0A84FF] tabular-nums mt-0.5 shrink-0">
                                {idx + 1}.
                              </span>
                              <span className="line-clamp-2 leading-snug break-words flex-1 min-w-0">
                                {label}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </header>

        {/* Full-Screen Scrollable Chat / Centered Greeting Area — flows all the way to top edge behind floating buttons */}
        <main
          ref={messagesPaneRef}
          onScroll={handleMessagesScroll}
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain scroll-smooth px-4 sm:px-6 pt-0 pb-2 flex flex-col relative z-10 w-full"
          id="aetrix-messages-pane"
        >
          {messages.length === 0 && !activeGeneration ? (
            <motion.section
              key="greeting-section"
              id="greeting-section"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.34, ease: [0.2, 0, 0, 1] }}
              className="flex-1 flex flex-col items-center justify-center text-center gap-3 pt-12 pb-4"
            >
              <AetrixCloudAvatar size={118} mood="greeting" tint="blue" floating={true} />
              <div className="space-y-1.5 mt-1">
                <h1 className="font-display text-[26px] sm:text-[32px] font-normal tracking-tight text-[#E0E2ED] text-balance leading-tight">
                  {getWeekdayGreeting()}
                </h1>
                <p className="font-sans text-[15px] sm:text-base text-[#C0C6D6] text-pretty">
                  What&apos;s on your mind today?
                </p>
              </div>
            </motion.section>
          ) : (
            <section
              key={activeConversationId || "active-thread"}
              id="chat-thread"
              className="flex-1 flex flex-col gap-4 pt-[68px] pb-6 w-full"
            >
                {messages.map((msg) => {
                  const isUser = msg.role === "user";
                  const isStreamingThis = !isUser && msg.id === streamingMessageId;
                  const isHighlighted = highlightedMsgId === msg.id;

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                      className={`flex flex-col w-full scroll-mt-[68px] transition-colors duration-300 ${
                        isUser ? "items-end" : "items-start"
                      } ${isHighlighted ? "bg-[#0A84FF]/8 -mx-4 px-4 sm:-mx-6 sm:px-6 py-2" : ""}`}
                      id={`message-container-${msg.id}`}
                    >
                      {!isUser && (
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <AetrixCloudMark className="w-4 h-4 shrink-0" variant="blue" />
                          <span className="text-[11.5px] font-medium text-[#9BA3B4] tracking-wide">
                            Aetrix AI
                          </span>
                        </div>
                      )}

                      <div
                        className={
                          isUser && inlineEditingMsgId === msg.id
                            ? "w-full max-w-[92%] sm:max-w-[82%]"
                            : isUser
                            ? "max-w-[84%] sm:max-w-[72%]"
                            : "w-full min-w-0"
                        }
                      >
                        {isUser && inlineEditingMsgId === msg.id ? (
                          <div className="w-full rounded-2xl bg-[#1C2027] border border-[#31353D] focus-within:border-[#0A84FF] p-3 space-y-2.5 transition-colors">
                            <textarea
                              ref={inlineEditRef}
                              value={inlineEditingText}
                              onChange={(e) => setInlineEditingText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Escape") {
                                  e.preventDefault();
                                  handleCancelInlineEdit();
                                } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                                  e.preventDefault();
                                  void handleSubmitInlineEdit(msg.id);
                                }
                              }}
                              rows={1}
                              aria-label="Edit question"
                              className="w-full bg-transparent border-0 p-0 text-[15px] leading-relaxed text-[#E8EAF2] placeholder:text-[#8B91A0] focus:ring-0 focus:outline-none resize-none max-h-[220px] overflow-y-auto"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={handleCancelInlineEdit}
                                className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#262A32] hover:bg-[#31353D] text-[#E0E2ED] cursor-pointer transition-colors"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isActiveConvBusy || !inlineEditingText.trim()}
                                onClick={() => void handleSubmitInlineEdit(msg.id)}
                                className="px-4 py-1.5 rounded-full text-xs font-medium bg-[#0A84FF] hover:bg-[#0073E0] disabled:opacity-45 text-white cursor-pointer transition-colors"
                              >
                                Send
                              </button>
                            </div>
                          </div>
                        ) : (
                        <div
                          onTouchStart={isUser ? (e) => handleMessageTouchStart(e, msg) : undefined}
                          onTouchMove={isUser ? handleMessageTouchMove : undefined}
                          onTouchEnd={isUser ? handleMessageTouchEnd : undefined}
                          onTouchCancel={isUser ? cancelMessagePress : undefined}
                          onContextMenu={
                            isUser
                              ? (e) => {
                                  e.preventDefault();
                                  openMessageContextMenu(msg, e.clientX, e.clientY, e.currentTarget);
                                }
                              : undefined
                          }
                          className={`break-words transition-all ${
                            isUser
                              ? "select-none [-webkit-touch-callout:none] [-webkit-user-select:none] rounded-2xl rounded-br-md bg-[#0A84FF] text-white px-4 py-2.5 text-[15px] leading-relaxed"
                              : "select-text w-full bg-transparent border-0 p-0 text-[#E8EAF2] text-[15.5px] sm:text-[16px]"
                          } ${
                            isUser && isMessageMenuOpen && selectedMsgForMenu?.id === msg.id
                              ? "ring-2 ring-[#0A84FF]/60 rounded-2xl"
                              : ""
                          }`}
                        >
                          {msg.images && msg.images.length > 0 && (
                            <div className={`grid gap-2 mb-2.5 ${msg.images.length === 1 ? "grid-cols-1 max-w-xs" : "grid-cols-2"}`}>
                              {msg.images.map((url, idx) => (
                                <img
                                  key={idx}
                                  src={url}
                                  alt={msg.imageNames?.[idx] || "Uploaded image"}
                                  referrerPolicy="no-referrer"
                                  className="rounded-xl w-full max-h-60 object-cover border border-[#31353D]"
                                />
                              ))}
                            </div>
                          )}

                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className="flex flex-col gap-1.5 mb-2.5">
                              {msg.attachments.map((att) => (
                                <a
                                  key={att.id}
                                  href={att.dataUrl}
                                  download={att.name}
                                  className={`flex items-center gap-2.5 p-2.5 rounded-xl text-xs border ${
                                    isUser
                                      ? "bg-white/10 border-white/15 text-white"
                                      : "bg-[#1C2027] border-[#31353D] text-[#E0E2ED]"
                                  }`}
                                >
                                  <FileText className="w-4 h-4 shrink-0" />
                                  <span className="truncate font-mono">{att.name}</span>
                                  <span className="text-[10px] opacity-75 shrink-0">{att.size}</span>
                                </a>
                              ))}
                            </div>
                          )}

                          {msg.voiceNoteUrl && (
                            <audio src={msg.voiceNoteUrl} controls className="h-8 mb-2 max-w-full" />
                          )}

                          <div className={isUser ? "whitespace-pre-wrap leading-relaxed" : "w-full space-y-1"}>
                            {isUser
                              ? msg.content
                              : isStreamingThis
                              ? (
                                <>
                                  <MarkdownRenderer content={streamingText || "..."} onCopyCode={copyToClipboard} />
                                  <span className="inline-block w-2 h-4 ml-1 bg-[#0A84FF] rounded-sm animate-pulse align-middle" />
                                  <RichContentBlocks richContent={activeGeneration?.richContent} />
                                </>
                              )
                              : (
                                <>
                                  <MarkdownRenderer content={msg.content} onCopyCode={copyToClipboard} />
                                  <RichContentBlocks richContent={msg.richContent} />
                                </>
                              )}
                          </div>
                        </div>
                        )}

                        {!isUser && !isStreamingThis && (
                          <div className="flex items-center gap-1 mt-2.5 -ml-1.5 text-[#8B91A0]">
                            <button
                              type="button"
                              onClick={() => copyToClipboard(msg.content, msg.id)}
                              className="p-2 rounded-lg hover:bg-[#1C2027] hover:text-white cursor-pointer transition-colors"
                              aria-label="Copy response"
                              title="Copy"
                            >
                              {copiedMsgId === msg.id ? (
                                <Check className="w-4 h-4 text-emerald-400" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => speakText(msg.content)}
                              className="p-2 rounded-lg hover:bg-[#1C2027] hover:text-white cursor-pointer transition-colors"
                              aria-label="Read aloud"
                              title="Read aloud"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => addToast("Marked helpful", "success")}
                              className="p-2 rounded-lg hover:bg-[#1C2027] hover:text-[#0A84FF] cursor-pointer transition-colors"
                              aria-label="Helpful"
                              title="Helpful"
                            >
                              <ThumbsUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => addToast("Feedback noted", "info")}
                              className="p-2 rounded-lg hover:bg-[#1C2027] hover:text-rose-400 cursor-pointer transition-colors"
                              aria-label="Not helpful"
                              title="Not helpful"
                            >
                              <ThumbsDown className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}

                {/* Live Streaming AI Response rendered straight from app-level store */}
                {activeGeneration?.status === "streaming" && (
                  <motion.div
                    key={activeGeneration.assistantMessageId}
                    id={`message-container-${activeGeneration.assistantMessageId}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.14 }}
                    className="flex flex-col items-start w-full"
                  >
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <AetrixCloudMark className="w-4 h-4 shrink-0" variant="blue" />
                      <span className="text-[11.5px] font-medium text-[#9BA3B4] tracking-wide">
                        Aetrix AI
                      </span>
                    </div>
                    <div className="w-full min-w-0 bg-transparent border-0 p-0 text-[#E8EAF2] text-[15.5px] sm:text-[16px]">
                      <div className="w-full space-y-1">
                        <MarkdownRenderer content={streamingText || ""} onCopyCode={copyToClipboard} />
                        <span className="inline-block w-2 h-4 ml-1 bg-[#0A84FF] rounded-sm animate-pulse align-middle" />
                        <RichContentBlocks richContent={activeGeneration.richContent} />
                      </div>
                    </div>
                  </motion.div>
                )}

                {isLoading && (
                  <motion.div
                    key="thinking"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2.5 py-2"
                    id="ai-loading-dots"
                  >
                    <AetrixCloudMark className="w-4 h-4 shrink-0" variant="blue" />
                    <div className="flex items-center gap-1" aria-label="Thinking">
                      <span
                        className="w-2 h-2 rounded-full bg-[#0A84FF] animate-bounce"
                        style={{ animationDelay: "0ms", animationDuration: "0.9s" }}
                      />
                      <span
                        className="w-2 h-2 rounded-full bg-[#0A84FF] animate-bounce"
                        style={{ animationDelay: "150ms", animationDuration: "0.9s" }}
                      />
                      <span
                        className="w-2 h-2 rounded-full bg-[#0A84FF] animate-bounce"
                        style={{ animationDelay: "300ms", animationDuration: "0.9s" }}
                      />
                    </div>
                    <span className="text-xs font-medium text-[#9BA3B4]">
                      {THINKING_STEPS[thinkingStep]}
                    </span>
                  </motion.div>
                )}
                <div ref={messagesEndRef} />
            </section>
          )}
        </main>

        {/* Floating Jump-to-Latest Button (shown when user scrolls up) */}
        <AnimatePresence>
          {showScrollToBottom && messages.length > 0 && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 10, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.92 }}
              transition={{ duration: 0.16 }}
              onClick={scrollToLatest}
              aria-label="Scroll to latest message"
              id="scroll-to-latest-btn"
              className="fixed left-1/2 -translate-x-1/2 bottom-[140px] z-30 w-9 h-9 rounded-full bg-[#1C2027]/95 border border-[#31353D] text-[#E0E2ED] hover:text-white hover:border-[#0A84FF]/60 shadow-[0_6px_20px_rgba(0,0,0,0.45)] flex items-center justify-center backdrop-blur-md cursor-pointer transition-colors"
            >
              <ArrowDown className="w-4 h-4" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Bottom Prompt Bar (Matches HTML mockup closely) */}
        <footer className="w-full max-w-3xl mx-auto px-5 pt-1 pb-2.5 relative z-20 shrink-0">
          {/* Attachment Previews */}
          <AnimatePresence>
            {(uploadingImages.length > 0 || selectedImages.length > 0 || uploadingAttachments.length > 0 || selectedAttachments.length > 0 || recordedAudioUrl) && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="flex flex-wrap items-center gap-2 mb-2 px-1"
              >
                {selectedImages.map((img) => (
                  <div key={img.id} className="relative w-12 h-12 rounded-xl overflow-hidden border border-[#E0E2ED] dark:border-[#31353D]">
                    <img src={img.dataUrl} alt={img.name} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setSelectedImages((prev) => prev.filter((i) => i.id !== img.id))}
                      className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#141416]/80 text-white flex items-center justify-center cursor-pointer"
                      aria-label="Remove image"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
                {selectedAttachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] text-xs"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#0A84FF]" />
                    <span className="truncate max-w-[120px] font-mono text-[11px]">{att.name}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                      className="text-[#5B5E67] hover:text-rose-500 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {recordedAudioUrl && (
                  <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-[#F4F5F7] dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D]">
                    <audio src={recordedAudioUrl} controls className="h-6 max-w-[180px]" />
                    <button
                      type="button"
                      onClick={() => setRecordedAudioUrl(null)}
                      className="text-[#5B5E67] hover:text-rose-500 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Editing Message Banner (preserves original message until user sends) */}
          <AnimatePresence>
            {editingComposerMsg && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="flex items-center justify-between gap-2 mb-2 px-3 py-2 rounded-2xl bg-[#1C2027] border border-[#0A84FF]/45"
                id="editing-composer-banner"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Pencil className="w-3.5 h-3.5 text-[#0A84FF] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#60B5FF] leading-tight">
                      Editing message
                    </p>
                    <p className="text-[11.5px] text-[#9BA3B4] truncate">
                      {editingComposerMsg.originalContent}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCancelComposerEdit}
                  aria-label="Cancel editing"
                  className="p-1 rounded-full text-[#9BA3B4] hover:text-white hover:bg-[#262A32] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Ask AETRIX Quoted Context Banner */}
          <AnimatePresence>
            {quotedContext && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="flex items-center justify-between gap-2 mb-2 px-3 py-2 rounded-2xl bg-[#1C2027] border border-[#0A84FF]/45"
                id="quoted-context-banner"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MessageSquarePlus className="w-3.5 h-3.5 text-[#0A84FF] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#60B5FF] leading-tight">
                      Ask AETRIX · Context attached
                    </p>
                    <p className="text-[11.5px] text-[#9BA3B4] truncate">
                      {quotedContext.text.replace(/\s+/g, " ")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQuotedContext(null)}
                  aria-label="Remove context"
                  className="p-1 rounded-full text-[#9BA3B4] hover:text-white hover:bg-[#262A32] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Selected AI Feature Chip (Google Stitch style) */}
          <AnimatePresence>
            {activeFeature && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                className="flex items-center gap-2 mb-2 px-1"
                id="active-ai-feature-chip"
              >
                <span className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1 rounded-full bg-[#0A84FF]/15 border border-[#0A84FF]/40 text-[#60B5FF] text-xs font-medium">
                  {activeFeature.id === "code" && <Code2 className="w-3.5 h-3.5" />}
                  {activeFeature.id === "translate" && <Languages className="w-3.5 h-3.5" />}
                  {activeFeature.id === "summarize" && <FileText className="w-3.5 h-3.5" />}
                  {activeFeature.id === "study" && <BookOpen className="w-3.5 h-3.5" />}
                  {activeFeature.id === "write" && <PenLine className="w-3.5 h-3.5" />}
                  {activeFeature.id === "ideas" && <Lightbulb className="w-3.5 h-3.5" />}
                  <span>{activeFeature.label}</span>
                  <button
                    type="button"
                    onClick={() => setActiveFeatureId(null)}
                    aria-label={`Remove ${activeFeature.label}`}
                    className="w-4 h-4 rounded-full hover:bg-[#0A84FF]/25 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ChatGPT-style Multiline Composer */}
          <form
            id="prompt-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-end gap-2 w-full rounded-[26px] bg-[#1C2027] border border-[#31353D] pl-3.5 pr-2 py-2 transition-colors duration-150"
          >
            <button
              type="button"
              disabled
              aria-disabled="true"
              aria-hidden="true"
              tabIndex={-1}
              id="composer-ai-features-btn"
              className="relative z-10 h-9 w-9 flex items-center justify-center bg-transparent text-[#E0E2ED] shrink-0 pointer-events-none select-none"
            >
              <Plus className="w-[22px] h-[22px]" strokeWidth={2} />
            </button>

            {isRecording ? (
              <div className="flex-1 flex items-center justify-between px-2 py-1.5">
                <span className="text-xs font-medium text-rose-500">
                  Listening · <span className="font-mono tabular-nums">{formatDuration(recordingDuration)}</span>
                </span>
                <button
                  type="button"
                  onClick={stopVoiceRecording}
                  className="px-3 py-1 rounded-full bg-rose-500 text-white text-xs font-medium cursor-pointer"
                >
                  Stop
                </button>
              </div>
            ) : (
              <textarea
                ref={inputRef}
                id="prompt-input"
                rows={1}
                enterKeyHint="enter"
                value={inputText}
                onChange={(e) => handleInputChange(e.target.value)}
                onKeyDown={(e) => {
                  const isCoarsePointer =
                    typeof window !== "undefined" &&
                    window.matchMedia?.("(pointer: coarse)").matches;
                  if (e.key === "Enter" && !e.shiftKey && !isCoarsePointer) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={
                  editingComposerMsg
                    ? "Edit your message..."
                    : activeFeature
                    ? activeFeature.placeholder
                    : "Ask Aetrix"
                }
                className="flex-1 bg-transparent border-0 p-0 py-1.5 font-sans text-[15px] text-[#E0E2ED] placeholder:text-[#8B91A0] focus:ring-0 focus:outline-none resize-none min-h-[24px] max-h-[180px] overflow-y-auto overscroll-contain leading-[1.45] whitespace-pre-wrap break-words"
              />
            )}

            {hasComposerContent && !isRecording ? (
              <button
                type="submit"
                id="send-message-btn"
                aria-label="Send message"
                disabled={isActiveConvBusy}
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all ${
                  isActiveConvBusy
                    ? "bg-[#262A32] text-[#8B91A0] cursor-not-allowed"
                    : "bg-[#0A84FF] hover:bg-[#0073E0] text-white active:scale-95 cursor-pointer"
                }`}
              >
                <ArrowUp className="w-[18px] h-[18px]" strokeWidth={2.2} />
              </button>
            ) : (
              <div className="flex items-center gap-2.5 shrink-0 h-9">
                <span className="h-[24px] w-[4px] rounded-full bg-[#4A4F5A] shrink-0" aria-hidden="true" />
                <button
                  type="button"
                  onClick={toggleVoiceRecording}
                  aria-label="Voice input"
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    isRecording
                      ? "bg-rose-500 text-white"
                      : "text-[#E0E2ED] hover:bg-[#262A32]"
                  }`}
                >
                  <Mic className="w-[19px] h-[19px]" strokeWidth={1.8} />
                </button>
              </div>
            )}
          </form>
        </footer>
      </div>

      {/* Persistent 3-Section Bottom Navigation: Home · Cloud · Library */}
      <BottomNav
        activeTab="home"
        onSelectTab={(tab) => {
          if (tab === "home") {
            // Preserve the current conversation, scroll position, and draft state
            return;
          } else if (tab === "cloud") {
            onOpenCloud?.();
          } else if (tab === "library") {
            onOpenLibrary?.();
          }
        }}
      />

      {/* Hidden File Pickers */}
      <input
        type="file"
        ref={imageInputRef}
        onChange={handleImageSelect}
        accept=".jpg,.jpeg,.png,.webp,image/*"
        className="hidden"
        multiple
      />
      <input
        type="file"
        ref={attachmentInputRef}
        onChange={handleAttachmentSelect}
        accept=".pdf,.docx,.doc,.txt,.zip,.csv,.json,.md"
        className="hidden"
        multiple
      />

      {/* Blurred AI Features Overlay Sheet (rendered at root level above header & BottomNav) */}
      <AnimatePresence>
        {isAttachMenuOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setIsAttachMenuOpen(false)}
              className="fixed inset-0 bg-[#10131B]/65 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              className="relative z-10 w-full max-w-md rounded-[26px] bg-[#181C23]/95 border border-[#31353D] shadow-[0_24px_60px_rgba(0,0,0,0.55)] p-4 mb-16 sm:mb-0"
              id="ai-features-overlay-sheet"
            >
              <div className="flex items-center justify-between px-1 mb-3">
                <div>
                  <h2 className="font-display text-[15px] text-[#E0E2ED] tracking-tight">
                    AI Features
                  </h2>
                  <p className="text-[11px] text-[#8B91A0]">
                    Choose a feature to add directly to chat
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAttachMenuOpen(false)}
                  aria-label="Close AI features"
                  className="w-8 h-8 rounded-full bg-[#262A32] text-[#C0C6D6] hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {HOME_AI_FEATURES.map((feat) => {
                  const isSelected = activeFeatureId === feat.id;
                  return (
                    <button
                      key={feat.id}
                      type="button"
                      onClick={() => {
                        setActiveFeatureId(feat.id);
                        setIsAttachMenuOpen(false);
                        setTimeout(() => inputRef.current?.focus(), 60);
                      }}
                      className={`flex flex-col items-start gap-1.5 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#0A84FF]/15 border-[#0A84FF] text-white"
                          : "bg-[#1C2027] border-[#31353D] text-[#E0E2ED] hover:border-[#0A84FF]/60 hover:bg-[#262A32]"
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-[#0A84FF]/15 text-[#0A84FF] flex items-center justify-center">
                        {feat.id === "code" && <Code2 className="w-4 h-4" />}
                        {feat.id === "translate" && <Languages className="w-4 h-4" />}
                        {feat.id === "summarize" && <FileText className="w-4 h-4" />}
                        {feat.id === "study" && <BookOpen className="w-4 h-4" />}
                        {feat.id === "write" && <PenLine className="w-4 h-4" />}
                        {feat.id === "ideas" && <Lightbulb className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="text-xs font-semibold leading-tight">
                          {feat.label}
                        </div>
                        <div className="text-[10.5px] text-[#8B91A0] mt-0.5 leading-snug">
                          {feat.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {onOpenFeatures && (
                <button
                  type="button"
                  onClick={() => {
                    setIsAttachMenuOpen(false);
                    onOpenFeatures();
                  }}
                  className="w-full mt-3 h-10 rounded-full bg-[#262A32] hover:bg-[#31353D] border border-[#31353D] text-xs font-medium text-[#E0E2ED] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-[#0A84FF]" />
                  <span>Browse all AI tools</span>
                </button>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* About Aetrix AI Modal */}
      <AnimatePresence>
        {showAboutModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAboutModal(false)}
              className="absolute inset-0 bg-[#10131B]/45 backdrop-blur-xs"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-[28px] p-7 shadow-2xl text-center z-10"
              id="about-aetrix-modal"
            >
              <div className="flex justify-center mb-3">
                <AetrixCloudAvatar size={72} mood="happy" tint="blue" floating={false} />
              </div>
              <h3 className="text-xl font-normal text-[#181C23] dark:text-[#E0E2ED] font-display">
                Aetrix <span className="text-[#0A84FF]">AI</span>
              </h3>
              <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6] mt-1 mb-5">
                Your proactive AI assistant
              </p>
              <div className="space-y-2.5 text-left text-xs bg-[#F4F5F7] dark:bg-[#181C23] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl p-4 mb-5">
                <div className="flex items-center justify-between border-b border-[#E0E2ED] dark:border-[#31353D] pb-2">
                  <span className="text-[#5B5E67] dark:text-[#C0C6D6]">CEO</span>
                  <span className="text-[#181C23] dark:text-white font-semibold">Thummala Mani</span>
                </div>
                <div className="flex items-center justify-between border-b border-[#E0E2ED] dark:border-[#31353D] pb-2">
                  <span className="text-[#5B5E67] dark:text-[#C0C6D6]">Publish Date</span>
                  <span className="text-[#181C23] dark:text-white font-semibold">9 Jun 2026</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5B5E67] dark:text-[#C0C6D6]">Version</span>
                  <span className="text-[#0A84FF] font-semibold">v2.50.14</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAboutModal(false)}
                className="w-full h-11 rounded-full bg-[#141416] dark:bg-[#0A84FF] text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* User Message Contextual Long-Press Menu */}
      <AnimatePresence>
        {isMessageMenuOpen && selectedMsgForMenu && selectedMsgForMenu.role === "user" && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={closeMessageContextMenu}
              onTouchStart={closeMessageContextMenu}
              className="fixed inset-0 bg-[#10131B]/45 backdrop-blur-[2px] z-50"
            />
            <motion.div
              role="menu"
              id="message-context-menu"
              initial={{ opacity: 0, scale: 0.94, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 4 }}
              transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
              style={{
                left: contextMenuPos?.left ?? 16,
                top: contextMenuPos?.top ?? 120,
              }}
              className="fixed z-50 w-[224px] rounded-2xl bg-[#1C2027]/98 border border-[#31353D] shadow-[0_18px_48px_rgba(0,0,0,0.65)] py-1.5 overflow-hidden backdrop-blur-md"
            >
              <button
                type="button"
                role="menuitem"
                id="ctx-user-copy"
                onClick={() => {
                  copyToClipboard(selectedMsgForMenu.content, selectedMsgForMenu.id);
                  closeMessageContextMenu();
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-[14px] font-medium text-[#E8EAF2] hover:bg-[#262A32] active:bg-[#2E333E] transition-colors cursor-pointer text-left"
              >
                <Copy className="w-4 h-4 text-[#0A84FF] shrink-0" />
                <span>Copy</span>
              </button>
              <div className="h-px bg-[#2A2F3A] mx-3" />
              <button
                type="button"
                role="menuitem"
                id="ctx-user-select-text"
                onClick={() => {
                  setSelectableText(selectedMsgForMenu.content);
                  setSelectTextMode("partial");
                  setIsSelectTextOpen(true);
                  closeMessageContextMenu();
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-[14px] font-medium text-[#E8EAF2] hover:bg-[#262A32] active:bg-[#2E333E] transition-colors cursor-pointer text-left"
              >
                <TextSelect className="w-4 h-4 text-[#0A84FF] shrink-0" />
                <span>Select Text</span>
              </button>
              <div className="h-px bg-[#2A2F3A] mx-3" />
              <button
                type="button"
                role="menuitem"
                id="ctx-user-edit"
                onClick={() => {
                  const target = selectedMsgForMenu;
                  closeMessageContextMenu();
                  loadMessageIntoComposer(target);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-[14px] font-medium text-[#E8EAF2] hover:bg-[#262A32] active:bg-[#2E333E] transition-colors cursor-pointer text-left"
              >
                <Pencil className="w-4 h-4 text-[#0A84FF] shrink-0" />
                <span>Edit Message</span>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Conversation Options Sheet */}
      <AnimatePresence>
        {isConvMenuOpen && selectedConvForMenu && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsConvMenuOpen(false)}
              className="fixed inset-0 bg-[#10131B]/40 backdrop-blur-xs z-50"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="fixed bottom-0 left-0 right-0 bg-white dark:bg-[#1C2027] border-t border-[#E0E2ED] dark:border-[#31353D] rounded-t-[28px] z-50 p-5 flex flex-col items-center"
            >
              <div className="w-10 h-1 bg-[#E0E2ED] dark:bg-[#414754] rounded-full mb-4" />
              <div className="w-full max-w-md flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRenameTitle(selectedConvForMenu.title);
                    setIsRenameOpen(true);
                    setIsConvMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-medium bg-[#F4F5F7] dark:bg-[#262A32] text-[#181C23] dark:text-[#E0E2ED] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4 text-[#0A84FF]" />
                  <span>Rename Chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConvToDeleteId(selectedConvForMenu.id);
                    setIsDeleteConfirmOpen(true);
                    setIsConvMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-medium bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Chat</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Edit Message Modal */}
      <AnimatePresence>
        {isEditingMsg && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#10131B]/45 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-[24px] p-5 space-y-4 shadow-2xl"
            >
              <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">Edit Message</h3>
              <textarea
                value={editingMsgContent}
                onChange={(e) => setEditingMsgContent(e.target.value)}
                rows={4}
                className="w-full bg-[#F4F5F7] dark:bg-[#181C23] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl p-3 text-xs text-[#181C23] dark:text-[#E0E2ED] outline-none focus:border-[#0A84FF]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingMsg(false)}
                  className="px-4 py-2 rounded-full text-xs font-medium bg-[#F4F5F7] dark:bg-[#262A32] text-[#5B5E67] dark:text-[#C0C6D6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEditMessage}
                  className="px-4 py-2 rounded-full text-xs font-medium bg-[#262A32] border border-[#31353D] text-[#E0E2ED] hover:bg-[#31353D] cursor-pointer"
                >
                  Save
                </button>
                {selectedMsgForMenu?.role === "user" && (
                  <button
                    type="button"
                    disabled={isActiveConvBusy || !editingMsgContent.trim()}
                    onClick={handleSaveAndResendMessage}
                    className="px-5 py-2 rounded-full text-xs font-medium bg-[#0A84FF] hover:bg-[#0A84FF]/90 disabled:opacity-50 text-white cursor-pointer"
                  >
                    Save &amp; Send
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Select Text / Select All Modal */}
      <AnimatePresence>
        {isSelectTextOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#10131B]/60 backdrop-blur-xs"
            onClick={() => setIsSelectTextOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#1C2027] border border-[#31353D] rounded-[24px] p-5 space-y-4 shadow-2xl"
              id="select-text-modal"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#E8EAF2]">
                  {selectTextMode === "all" ? "Select All" : "Select Text"}
                </h3>
                <span className="text-[11px] text-[#8B91A0]">
                  {selectTextMode === "all"
                    ? "All text selected"
                    : "Hold & drag to select part"}
                </span>
              </div>
              <div
                ref={selectableDivRef}
                className="bg-[#14171D] border border-[#31353D] rounded-2xl p-3.5 text-[14.5px] leading-relaxed text-[#E8EAF2] max-h-72 overflow-y-auto whitespace-pre-wrap select-text selection:bg-[#0A84FF]/40 selection:text-white"
              >
                {selectableText}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSelectTextOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-medium bg-[#262A32] hover:bg-[#31353D] text-[#C0C6D6] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const selected =
                      typeof window !== "undefined"
                        ? window.getSelection()?.toString() || ""
                        : "";
                    const toCopy =
                      selectTextMode === "partial" && selected.trim()
                        ? selected
                        : selectableText;
                    copyToClipboard(toCopy);
                    setIsSelectTextOpen(false);
                  }}
                  className="px-5 py-2 rounded-full text-xs font-medium bg-[#0A84FF] hover:bg-[#0073E0] text-white cursor-pointer"
                >
                  {selectTextMode === "all" ? "Copy All" : "Copy"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Rename Chat Modal */}
      <AnimatePresence>
        {isRenameOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#10131B]/45 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-white dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-[24px] p-5 space-y-4 shadow-2xl"
            >
              <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">Rename Chat</h3>
              <input
                type="text"
                value={renameTitle}
                onChange={(e) => setRenameTitle(e.target.value)}
                autoFocus
                className="w-full bg-[#F4F5F7] dark:bg-[#181C23] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl px-4 py-2.5 text-xs text-[#181C23] dark:text-[#E0E2ED] outline-none focus:border-[#0A84FF]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRenameOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-medium bg-[#F4F5F7] dark:bg-[#262A32] text-[#5B5E67] dark:text-[#C0C6D6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRenameSave}
                  className="px-5 py-2 rounded-full text-xs font-medium bg-[#141416] dark:bg-[#0A84FF] text-white cursor-pointer"
                >
                  Save
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Chat Confirm Modal */}
      <AnimatePresence>
        {isDeleteConfirmOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#10131B]/45 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-white dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-[24px] p-5 space-y-4 shadow-2xl"
            >
              <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">Delete Chat?</h3>
              <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6]">This removes the conversation from your device history.</p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsDeleteConfirmOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-medium bg-[#F4F5F7] dark:bg-[#262A32] text-[#5B5E67] dark:text-[#C0C6D6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (convToDeleteId) handleDeleteConversation(convToDeleteId);
                    setIsDeleteConfirmOpen(false);
                    setConvToDeleteId(null);
                  }}
                  className="px-5 py-2 rounded-full text-xs font-medium bg-rose-600 text-white cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Clear All Confirm Modal */}
      <AnimatePresence>
        {showClearAllConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#10131B]/45 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-white dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-[24px] p-5 space-y-4 shadow-2xl"
            >
              <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">Clear all chats?</h3>
              <p className="text-xs text-[#5B5E67] dark:text-[#C0C6D6]">All saved conversations on this device will be permanently removed.</p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowClearAllConfirm(false)}
                  className="px-4 py-2 rounded-full text-xs font-medium bg-[#F4F5F7] dark:bg-[#262A32] text-[#5B5E67] dark:text-[#C0C6D6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleClearAllChats}
                  className="px-5 py-2 rounded-full text-xs font-medium bg-rose-600 text-white cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
