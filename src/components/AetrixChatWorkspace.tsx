import React, { useState, useRef, useEffect } from "react";
import {
  AlignLeft, SquarePen, Plus, Mic, ArrowUp, X, Folder, BookOpen,
  Settings, LayoutGrid, Copy, Code2, Languages, PenLine, Lightbulb,
  ThumbsUp, ThumbsDown, Volume2, MessageSquare, ChevronRight,
  User, UserPlus, Info, LogOut, FileText, Trash2, Edit3
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { AetrixCloudAvatar, AetrixCloudMark } from "./AetrixCloudAvatar";
import BottomNav from "./BottomNav";
import { readJsonResponse, extractApiError } from "../utils/safeFetchJson";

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

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  image?: string;
  imageName?: string;
  images?: string[];
  imageNames?: string[];
  attachments?: {
    id: string;
    name: string;
    size: string;
    type: string;
    dataUrl: string;
  }[];
  voiceNoteUrl?: string;
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
}

function getWeekdayGreeting(): string {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return `Happy ${days[new Date().getDay()]}`;
}

export default function AetrixChatWorkspace({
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
  onOpenLibrary,
  onOpenCloud,
  onOpenProfile,
  onOpenSettings,
}: {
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
  onOpenLibrary?: () => void;
  onOpenCloud?: () => void;
  onOpenProfile?: () => void;
  onOpenSettings?: () => void;
}) {

  // Navigation & UI state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAttachMenuOpen, setIsAttachMenuOpen] = useState(false);
  const [activeSessionTitle, setActiveSessionTitle] = useState("New Chat");
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);
  const [activeFeatureId, setActiveFeatureId] = useState<string | null>(null);
  const [thinkingStep, setThinkingStep] = useState(0);

  // Chatting State
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [inputText, setInputText] = useState(savedInputText || "");
  const [isLoading, setIsLoading] = useState(false);
  const [toasts, setToasts] = useState<{ id: string; type: "success" | "info" | "error"; message: string }[]>([]);

  // Animated flow & streaming states
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [streamingText, setStreamingText] = useState("");
  const streamTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [isSendPulsing, setIsSendPulsing] = useState(false);

  const activeFeature = HOME_AI_FEATURES.find((f) => f.id === activeFeatureId) || null;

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
  const [isEditingMsg, setIsEditingMsg] = useState(false);
  const [editingMsgContent, setEditingMsgContent] = useState("");
  const [isSelectTextOpen, setIsSelectTextOpen] = useState(false);
  const [selectableText, setSelectableText] = useState("");

  const [selectedConvForMenu, setSelectedConvForMenu] = useState<Conversation | null>(null);
  const [isConvMenuOpen, setIsConvMenuOpen] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [renameTitle, setRenameTitle] = useState("");
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [convToDeleteId, setConvToDeleteId] = useState<string | null>(null);

  const messagePressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMessageLongPressedRef = useRef(false);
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

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const addToast = (message: string, type: "success" | "info" | "error" = "info") => {
    const id = Date.now().toString() + "-" + Math.floor(Math.random() * 100000);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  };

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (streamTimerRef.current) clearInterval(streamTimerRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    };
  }, []);

  // Load conversations
  useEffect(() => {
    const key = `aetrix_conversations_${userEmail || "guest"}`;
    try {
      const stored = localStorage.getItem(key);
      setConversations(stored ? JSON.parse(stored) : []);
    } catch {
      setConversations([]);
    }
  }, [userEmail]);

  // Sync savedInputText from parent
  useEffect(() => {
    if (savedInputText !== undefined && savedInputText !== inputText) {
      setInputText(savedInputText);
    }
  }, [savedInputText]);

  // Auto-grow textarea height smoothly
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [inputText]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, streamingText]);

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

  const updateConversationStateAndStorage = (convId: string, title: string, newMessages: Message[]) => {
    setConversations((prevList) => {
      const existingIdx = prevList.findIndex((c) => c.id === convId);
      let updatedList: Conversation[];
      if (existingIdx !== -1) {
        updatedList = [...prevList];
        updatedList[existingIdx] = {
          ...prevList[existingIdx],
          title,
          messages: newMessages,
          updatedAt: Date.now(),
        };
      } else {
        updatedList = [
          { id: convId, title, messages: newMessages, updatedAt: Date.now() },
          ...prevList,
        ];
      }
      updatedList.sort((a, b) => b.updatedAt - a.updatedAt);

      try {
        localStorage.setItem(`aetrix_conversations_${userEmail || "guest"}`, JSON.stringify(updatedList));
      } catch {
        // ignore quota errors
      }
      return updatedList;
    });
  };

  const finishStreamInstantly = (targetId?: string, fullContent?: string) => {
    if (streamTimerRef.current) {
      clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    const idToComplete = targetId || streamingMessageId;
    if (idToComplete && fullContent) {
      setMessages((prev) => prev.map((m) => (m.id === idToComplete ? { ...m, content: fullContent } : m)));
    }
    setStreamingMessageId(null);
    setStreamingText("");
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
            setInputText((prev) => (prev.trim() ? `${prev.trim()} ${transcript.trim()}` : transcript.trim()));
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

  // Send message with animated flow
  const handleSend = async (overridePrompt?: string) => {
    const textToSend = overridePrompt !== undefined ? overridePrompt : inputText;
    if (!textToSend.trim() && selectedImages.length === 0 && selectedAttachments.length === 0 && !recordedAudioUrl) {
      return;
    }

    setIsSendPulsing(true);
    setTimeout(() => setIsSendPulsing(false), 550);
    setIsAttachMenuOpen(false);

    const userImages = selectedImages.map((img) => img.dataUrl);
    const userImageNames = selectedImages.map((img) => img.name);
    const userAttachments = selectedAttachments;
    const userVoiceNote = recordedAudioUrl || undefined;
    const userImg = userImages[0];
    const userImgName = userImageNames[0];

    setInputText("");
    onSaveInputText("");
    setSelectedImages([]);
    setSelectedAttachments([]);
    setRecordedAudioUrl(null);

    const userMsg: Message = {
      id: `user-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
      role: "user",
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      image: userImg,
      imageName: userImgName,
      images: userImages,
      imageNames: userImageNames,
      attachments: userAttachments,
      voiceNoteUrl: userVoiceNote,
    };

    let convId = activeConversationId;
    let title = activeSessionTitle;

    if (!convId) {
      convId = `conv-${Date.now()}`;
      if (textToSend.trim()) {
        title = textToSend.trim().slice(0, 34) + (textToSend.trim().length > 34 ? "..." : "");
      } else if (userImageNames[0]) {
        title = `Image: ${userImageNames[0]}`;
      } else if (userAttachments[0]) {
        title = `File: ${userAttachments[0].name}`;
      } else {
        title = "Voice Note";
      }
      setActiveConversationId(convId);
      setActiveSessionTitle(title);
    }

    const updatedUserMessages = [...messages, userMsg];
    setMessages(updatedUserMessages);
    updateConversationStateAndStorage(convId, title, updatedUserMessages);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedUserMessages.map((m) => ({
            role: m.role,
            content: m.content,
            image: m.image,
            imageName: m.imageName,
            images: m.images,
            imageNames: m.imageNames,
            attachments: m.attachments,
            voiceNoteUrl: m.voiceNoteUrl,
          })),
          customSystemInstruction: activeFeature?.instruction,
        }),
      });

      const { data, rawText } = await readJsonResponse(response);
      if (!response.ok || !data?.text) {
        throw new Error(
          extractApiError(response, data, rawText, "Unable to get a response right now.")
        );
      }

      const fullText: string = data.text;
      const assistantId = `ai-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
      const assistantMsg: Message = {
        id: assistantId,
        role: "assistant",
        content: fullText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setIsLoading(false);

      if (streamTimerRef.current) clearInterval(streamTimerRef.current);
      setStreamingMessageId(assistantId);
      setStreamingText("");

      let idx = 0;
      const step = Math.max(8, Math.ceil(fullText.length / 22));
      streamTimerRef.current = setInterval(() => {
        idx = Math.min(idx + step, fullText.length);
        setStreamingText(fullText.slice(0, idx));
        if (idx >= fullText.length) {
          if (streamTimerRef.current) {
            clearInterval(streamTimerRef.current);
            streamTimerRef.current = null;
          }
          setStreamingMessageId(null);
          setStreamingText("");
          setMessages((prev) => {
            const updatedAll = prev.map((m) => (m.id === assistantId ? { ...m, content: fullText } : m));
            updateConversationStateAndStorage(convId!, title, updatedAll);
            return updatedAll;
          });
        }
      }, 14);
    } catch (err: any) {
      const errorMsg: Message = {
        id: `ai-err-${Date.now()}`,
        role: "assistant",
        content: `Could not reach Aetrix AI: ${err?.message || "Please try again in a moment."}`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => {
        const updatedAll = [...prev, errorMsg];
        updateConversationStateAndStorage(convId!, title, updatedAll);
        return updatedAll;
      });
      setIsLoading(false);
    }
  };

  // Long press & editing helpers
  const handleMessagePressStart = (msg: Message) => {
    isMessageLongPressedRef.current = false;
    if (messagePressTimerRef.current) clearTimeout(messagePressTimerRef.current);
    messagePressTimerRef.current = setTimeout(() => {
      isMessageLongPressedRef.current = true;
      setSelectedMsgForMenu(msg);
      setIsMessageMenuOpen(true);
    }, 550);
  };
  const handleMessagePressEnd = (e: React.MouseEvent | React.TouchEvent) => {
    if (messagePressTimerRef.current) {
      clearTimeout(messagePressTimerRef.current);
      messagePressTimerRef.current = null;
    }
    if (isMessageLongPressedRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  const cancelMessagePress = () => {
    if (messagePressTimerRef.current) {
      clearTimeout(messagePressTimerRef.current);
      messagePressTimerRef.current = null;
    }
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
    const conv = conversations.find((c) => c.id === convId);
    if (!conv) return;
    setActiveConversationId(conv.id);
    setActiveSessionTitle(conv.title);
    setMessages(conv.messages);
    setIsSidebarOpen(false);
  };

  const handleDeleteConversation = (convId: string) => {
    setConversations((prevList) => {
      const updated = prevList.filter((c) => c.id !== convId);
      try {
        localStorage.setItem(`aetrix_conversations_${userEmail || "guest"}`, JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (activeConversationId === convId) {
      setMessages([]);
      setActiveConversationId(null);
      setActiveSessionTitle("New Chat");
    }
    addToast("Chat deleted", "info");
  };

  const handleRenameSave = () => {
    if (!selectedConvForMenu || !renameTitle.trim()) return;
    const convId = selectedConvForMenu.id;
    const nextTitle = renameTitle.trim();
    setConversations((prev) => {
      const updated = prev.map((c) => (c.id === convId ? { ...c, title: nextTitle, updatedAt: Date.now() } : c));
      try {
        localStorage.setItem(`aetrix_conversations_${userEmail || "guest"}`, JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (activeConversationId === convId) setActiveSessionTitle(nextTitle);
    setIsRenameOpen(false);
    setSelectedConvForMenu(null);
    addToast("Chat renamed", "success");
  };

  const handleSaveEditMessage = () => {
    if (!selectedMsgForMenu) return;
    const updated = messages.map((m) => (m.id === selectedMsgForMenu.id ? { ...m, content: editingMsgContent } : m));
    setMessages(updated);
    if (activeConversationId) updateConversationStateAndStorage(activeConversationId, activeSessionTitle, updated);
    setIsEditingMsg(false);
    setSelectedMsgForMenu(null);
    addToast("Message updated", "success");
  };

  const handleClearAllChats = () => {
    setConversations([]);
    try {
      localStorage.setItem(`aetrix_conversations_${userEmail || "guest"}`, JSON.stringify([]));
    } catch {}
    setMessages([]);
    setActiveConversationId(null);
    setActiveSessionTitle("New Chat");
    setShowClearAllConfirm(false);
    addToast("All chats cleared", "success");
  };

  const resetToEmptyState = () => {
    if (streamTimerRef.current) {
      clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    setStreamingMessageId(null);
    setStreamingText("");
    setMessages([]);
    setActiveSessionTitle("New Chat");
    setActiveConversationId(null);
    setIsSidebarOpen(false);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    addToast("Copied", "success");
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

  // Dual-theme markdown renderer
  const parseInline = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-semibold text-[#181C23] dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={i}
            className="bg-[#EBEDF8] dark:bg-[#262A32] text-[#005AB3] dark:text-[#AAC7FF] px-1.5 py-0.5 rounded font-mono text-xs"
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
    return lines.map((line, idx) => {
      if (line.startsWith("### ")) {
        return (
          <h3 key={idx} className="text-[#181C23] dark:text-[#E0E2ED] text-[15px] font-semibold mt-3 mb-1.5 font-display">
            {line.substring(4)}
          </h3>
        );
      }
      if (line.startsWith("## ")) {
        return (
          <h2 key={idx} className="text-[#181C23] dark:text-[#E0E2ED] text-base font-semibold mt-4 mb-2 border-b border-[#E0E2ED] dark:border-[#31353D] pb-1 font-display">
            {line.substring(3)}
          </h2>
        );
      }
      if (line.startsWith("# ")) {
        return (
          <h1 key={idx} className="text-[#181C23] dark:text-[#E0E2ED] text-lg font-semibold mt-4 mb-2 font-display">
            {line.substring(2)}
          </h1>
        );
      }
      if (line.trim().startsWith("* ") || line.trim().startsWith("- ")) {
        return (
          <div key={idx} className="flex items-start gap-2 my-1 pl-1 text-[#181C23] dark:text-[#E0E2ED] text-sm leading-relaxed">
            <span className="text-[#0A84FF] mt-0.5 shrink-0 font-bold">•</span>
            <span>{parseInline(line.trim().substring(2))}</span>
          </div>
        );
      }
      if (/^\d+\.\s/.test(line.trim())) {
        const num = line.trim().match(/^\d+/)?.[0];
        const rest = line.trim().replace(/^\d+\.\s/, "");
        return (
          <div key={idx} className="flex items-start gap-2 my-1 pl-1 text-[#181C23] dark:text-[#E0E2ED] text-sm leading-relaxed">
            <span className="text-[#0A84FF] font-semibold text-xs mt-0.5 tabular-nums">{num}.</span>
            <span>{parseInline(rest)}</span>
          </div>
        );
      }
      if (line.trim() === "") return <div key={idx} className="h-1.5" />;
      return (
        <p key={idx} className="text-[#181C23] dark:text-[#E0E2ED] text-sm leading-relaxed my-0.5 font-sans select-text whitespace-pre-wrap">
          {parseInline(line)}
        </p>
      );
    });
  };

  const hasComposerContent =
    Boolean(inputText.trim()) ||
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
                    <AetrixCloudMark className="w-7 h-6 shrink-0" variant="blue" />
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
                        const isActive = activeConversationId === conv.id;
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
                              isActive
                                ? "bg-[#264778]/60 text-[#AAC7FF] font-medium"
                                : "text-[#C0C6D6] hover:bg-[#262A32] hover:text-white"
                            }`}
                          >
                            <span className="truncate flex-1 pr-2">{conv.title}</span>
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

      {/* Main Home Content Area (Matches provided HTML mockup closely + responsive desktop width) */}
      <div className="flex-1 flex flex-col min-h-0 w-full relative overflow-hidden bg-white dark:bg-[#10131B] transition-colors duration-200">
        {/* Soft atmospheric blue glow behind hero greeting */}
        <div
          className={`absolute inset-x-0 top-0 pointer-events-none transition-opacity duration-500 z-0 ${
            messages.length === 0 ? "h-[65%] opacity-100 aetrix-sky-bloom" : "h-[30%] opacity-40 aetrix-sky-soft"
          }`}
        />

        {/* Top Bar — Menu left, New Chat right */}
        <header className="w-full max-w-4xl mx-auto flex items-center justify-between px-5 pt-4 pb-2 relative z-20 shrink-0">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open menu"
            id="home-menu-btn"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#1C2027] text-[#E0E2ED] border border-[#31353D] transition-colors duration-150 hover:bg-[#262A32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] cursor-pointer"
          >
            <AlignLeft className="w-[18px] h-[18px]" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={resetToEmptyState}
            aria-label="New chat"
            title="New chat"
            id="home-new-chat-btn"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#1C2027] text-[#E0E2ED] border border-[#31353D] transition-colors duration-150 hover:bg-[#262A32] hover:border-[#0A84FF]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] cursor-pointer"
          >
            <SquarePen className="w-[18px] h-[18px]" strokeWidth={1.8} />
          </button>
        </header>

        {/* Scrollable Chat / Centered Greeting Area */}
        <main
          className="flex-1 min-h-0 overflow-y-auto px-5 py-3 flex flex-col relative z-10 w-full max-w-4xl mx-auto"
          id="aetrix-messages-pane"
        >
          <AnimatePresence mode="wait">
            {messages.length === 0 ? (
              <motion.section
                key="greeting-section"
                id="greeting-section"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16, filter: "blur(4px)" }}
                transition={{ duration: 0.34, ease: [0.2, 0, 0, 1] }}
                className="flex-1 flex flex-col items-center justify-center text-center gap-3 pb-4"
              >
                <AetrixCloudAvatar size={118} mood="greeting" tint="blue" floating={true} />
                <div className="space-y-1.5 mt-1">
                  <h1 className="font-display text-[26px] sm:text-[32px] font-normal tracking-tight text-[#181C23] dark:text-[#E0E2ED] text-balance leading-tight">
                    {getWeekdayGreeting()}
                  </h1>
                  <p className="font-sans text-[15px] sm:text-base text-[#5B5E67] dark:text-[#C0C6D6] text-pretty">
                    What&apos;s on your mind today?
                  </p>
                </div>
              </motion.section>
            ) : (
              <motion.section
                key="chat-thread"
                id="chat-thread"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col gap-3.5 py-2 pb-4 max-w-3xl w-full mx-auto"
              >
                {messages.map((msg) => {
                  const isUser = msg.role === "user";
                  const isStreamingThis = !isUser && msg.id === streamingMessageId;

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 14, scale: 0.985 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
                      className={`flex gap-2.5 w-full ${isUser ? "justify-end" : "justify-start"}`}
                      id={`message-container-${msg.id}`}
                    >
                      {!isUser && (
                        <div className="w-8 h-8 rounded-full bg-[#EBEDF8] dark:bg-[#1C2027] flex items-center justify-center shrink-0 mt-0.5">
                          <AetrixCloudMark className="w-5 h-4" variant="blue" />
                        </div>
                      )}

                      <div className={isUser ? "max-w-[82%] sm:max-w-[70%]" : "flex-1 min-w-0 max-w-[88%]"}>
                        <div
                          onMouseDown={() => handleMessagePressStart(msg)}
                          onMouseUp={handleMessagePressEnd}
                          onMouseLeave={cancelMessagePress}
                          onTouchStart={() => handleMessagePressStart(msg)}
                          onTouchEnd={handleMessagePressEnd}
                          onTouchMove={cancelMessagePress}
                          onTouchCancel={cancelMessagePress}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setSelectedMsgForMenu(msg);
                            setIsMessageMenuOpen(true);
                          }}
                          className={`break-words cursor-pointer transition-colors ${
                            isUser
                              ? "rounded-2xl rounded-br-md bg-[#141416] dark:bg-[#0A84FF] text-white px-4 py-2.5 text-sm"
                              : "rounded-2xl rounded-tl-md bg-[#F4F5F7] dark:bg-[#181C23] text-[#181C23] dark:text-[#E0E2ED] border border-[#E0E2ED] dark:border-[#31353D] px-4 py-3 text-sm"
                          }`}
                        >
                          {isStreamingThis && null}

                          {msg.images && msg.images.length > 0 && (
                            <div className={`grid gap-2 mb-2.5 ${msg.images.length === 1 ? "grid-cols-1 max-w-xs" : "grid-cols-2"}`}>
                              {msg.images.map((url, idx) => (
                                <img
                                  key={idx}
                                  src={url}
                                  alt={msg.imageNames?.[idx] || "Uploaded image"}
                                  referrerPolicy="no-referrer"
                                  className="rounded-xl w-full max-h-60 object-cover border border-[#E0E2ED] dark:border-[#31353D]"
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
                                      : "bg-white dark:bg-[#1C2027] border-[#E0E2ED] dark:border-[#31353D] text-[#181C23] dark:text-[#E0E2ED]"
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

                          <div className={isUser ? "whitespace-pre-wrap leading-relaxed" : "space-y-1.5"}>
                            {isUser
                              ? msg.content
                              : isStreamingThis
                              ? (
                                <>
                                  {renderMarkdown(streamingText || "...")}
                                  <span className="inline-block w-1.5 h-3.5 ml-1 bg-[#0A84FF] rounded-sm animate-pulse align-middle" />
                                </>
                              )
                              : renderMarkdown(msg.content)}
                          </div>
                        </div>

                        {!isUser && !isStreamingThis && (
                          <div className="flex items-center gap-0.5 px-1 mt-1 text-[#5B5E67] dark:text-[#8B91A0]">
                            <button
                              type="button"
                              onClick={() => copyToClipboard(msg.content)}
                              className="p-1.5 rounded-lg hover:bg-[#F4F5F7] dark:hover:bg-[#1C2027] hover:text-[#181C23] dark:hover:text-white cursor-pointer transition-colors"
                              aria-label="Copy response"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => speakText(msg.content)}
                              className="p-1.5 rounded-lg hover:bg-[#F4F5F7] dark:hover:bg-[#1C2027] hover:text-[#181C23] dark:hover:text-white cursor-pointer transition-colors"
                              aria-label="Read aloud"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => addToast("Marked helpful", "success")}
                              className="p-1.5 rounded-lg hover:bg-[#F4F5F7] dark:hover:bg-[#1C2027] hover:text-[#0A84FF] cursor-pointer transition-colors"
                              aria-label="Helpful"
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => addToast("Feedback noted", "info")}
                              className="p-1.5 rounded-lg hover:bg-[#F4F5F7] dark:hover:bg-[#1C2027] hover:text-rose-500 cursor-pointer transition-colors"
                              aria-label="Not helpful"
                            >
                              <ThumbsDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}

                {isLoading && (
                  <motion.div
                    key="thinking"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2.5 py-2 pl-1"
                    id="ai-loading-dots"
                  >
                    <div className="w-8 h-8 rounded-full bg-[#1C2027] flex items-center justify-center shrink-0">
                      <AetrixCloudMark className="w-5 h-4" variant="blue" />
                    </div>
                    <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[#181C23] border border-[#31353D]/80">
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
                      <span className="text-xs font-medium text-[#C0C6D6]">
                        {THINKING_STEPS[thinkingStep]}
                      </span>
                    </div>
                  </motion.div>
                )}
                <div ref={messagesEndRef} />
              </motion.section>
            )}
          </AnimatePresence>
        </main>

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

          {/* Blurred AI Features Overlay Sheet (Photos & Files removed) */}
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
                  className="relative z-10 w-full max-w-md rounded-[26px] bg-[#181C23]/95 border border-[#31353D] shadow-[0_24px_60px_rgba(0,0,0,0.55)] p-4 mb-14 sm:mb-0"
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

          {/* Rounded-Full Input Pill */}
          <form
            id="prompt-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className={`flex items-center gap-2 w-full rounded-full bg-[#1C2027] border px-3 py-1.5 transition-all duration-150 ${
              isSendPulsing
                ? "border-[#0A84FF] ring-2 ring-[#0A84FF]/25"
                : "border-[#31353D] focus-within:border-[#0A84FF] focus-within:ring-1 focus-within:ring-[#0A84FF]"
            }`}
          >
            <button
              type="button"
              onClick={() => setIsAttachMenuOpen((v) => !v)}
              aria-label="Open AI features"
              id="composer-ai-features-btn"
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                isAttachMenuOpen
                  ? "bg-[#0A84FF] text-white"
                  : "text-[#E0E2ED] hover:bg-[#262A32]"
              }`}
            >
              <Plus className="w-5 h-5" strokeWidth={1.8} />
            </button>

            {isRecording ? (
              <div className="flex-1 flex items-center justify-between px-2 py-1">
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
                value={inputText}
                onChange={(e) => handleInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={activeFeature ? activeFeature.placeholder : "Ask anything"}
                className="flex-1 bg-transparent border-0 p-0 py-1.5 font-sans text-sm text-[#E0E2ED] placeholder:text-[#8B91A0] focus:ring-0 focus:outline-none resize-none max-h-[132px] leading-snug"
              />
            )}

            {hasComposerContent && !isRecording ? (
              <button
                type="submit"
                id="send-message-btn"
                aria-label="Send message"
                className="w-9 h-9 rounded-full bg-[#0A84FF] hover:bg-[#0073E0] text-white flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
              >
                <ArrowUp className="w-[18px] h-[18px]" strokeWidth={2.2} />
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleVoiceRecording}
                aria-label="Voice input"
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  isRecording
                    ? "bg-rose-500 text-white"
                    : "text-[#181C23] dark:text-[#E0E2ED] hover:bg-[#EBEDF8] dark:hover:bg-[#262A32]"
                }`}
              >
                <Mic className="w-[19px] h-[19px]" strokeWidth={1.8} />
              </button>
            )}
          </form>
        </footer>
      </div>

      {/* Persistent 3-Section Bottom Navigation: Home · Cloud · Library */}
      <BottomNav
        activeTab="home"
        onSelectTab={(tab) => {
          if (tab === "home") {
            resetToEmptyState();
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

      {/* Message Options Sheet */}
      <AnimatePresence>
        {isMessageMenuOpen && selectedMsgForMenu && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMessageMenuOpen(false)}
              className="fixed inset-0 bg-[#10131B]/40 backdrop-blur-xs z-50"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="fixed bottom-0 left-0 right-0 bg-white dark:bg-[#1C2027] border-t border-[#E0E2ED] dark:border-[#31353D] rounded-t-[28px] z-50 p-5 flex flex-col items-center"
            >
              <div className="w-10 h-1 bg-[#E0E2ED] dark:bg-[#414754] rounded-full mb-4" />
              <div className="w-full max-w-md flex flex-col gap-2">
                {selectedMsgForMenu.role === "user" && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMsgContent(selectedMsgForMenu.content);
                      setIsEditingMsg(true);
                      setIsMessageMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-medium bg-[#F4F5F7] dark:bg-[#262A32] text-[#181C23] dark:text-[#E0E2ED] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4 text-[#0A84FF]" />
                    <span>Edit Message</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    copyToClipboard(selectedMsgForMenu.content);
                    setIsMessageMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-medium bg-[#F4F5F7] dark:bg-[#262A32] text-[#181C23] dark:text-[#E0E2ED] cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-[#0A84FF]" />
                  <span>Copy Message</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectableText(selectedMsgForMenu.content);
                    setIsSelectTextOpen(true);
                    setIsMessageMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-medium bg-[#F4F5F7] dark:bg-[#262A32] text-[#181C23] dark:text-[#E0E2ED] cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#0A84FF]" />
                  <span>Select Text</span>
                </button>
              </div>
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
                  className="px-5 py-2 rounded-full text-xs font-medium bg-[#141416] dark:bg-[#0A84FF] text-white cursor-pointer"
                >
                  Save
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Select Text Modal */}
      <AnimatePresence>
        {isSelectTextOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#10131B]/45 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-[#1C2027] border border-[#E0E2ED] dark:border-[#31353D] rounded-[24px] p-5 space-y-4 shadow-2xl"
            >
              <h3 className="text-sm font-semibold text-[#181C23] dark:text-[#E0E2ED]">Select Text</h3>
              <div className="bg-[#F4F5F7] dark:bg-[#181C23] border border-[#E0E2ED] dark:border-[#31353D] rounded-2xl p-3 text-xs text-[#181C23] dark:text-[#E0E2ED] max-h-60 overflow-y-auto whitespace-pre-wrap select-text">
                {selectableText}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    copyToClipboard(selectableText);
                    setIsSelectTextOpen(false);
                  }}
                  className="px-5 py-2 rounded-full text-xs font-medium bg-[#141416] dark:bg-[#0A84FF] text-white cursor-pointer"
                >
                  Copy All
                </button>
                <button
                  type="button"
                  onClick={() => setIsSelectTextOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-medium bg-[#F4F5F7] dark:bg-[#262A32] text-[#5B5E67] dark:text-[#C0C6D6] cursor-pointer"
                >
                  Close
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
