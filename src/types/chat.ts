export interface ChatAttachment {
  id: string;
  name: string;
  size: string;
  type: string;
  dataUrl: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  image?: string;
  imageName?: string;
  images?: string[];
  imageNames?: string[];
  attachments?: ChatAttachment[];
  voiceNoteUrl?: string;
  isError?: boolean;
}

export interface ChatConversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

export type GenerationStatus = "idle" | "loading" | "streaming" | "error";

export interface InFlightGeneration {
  convId: string;
  assistantMessageId: string;
  status: GenerationStatus;
  streamingText: string;
  error?: string;
  startedAt: number;
}
