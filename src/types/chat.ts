export interface ChatAttachment {
  id: string;
  name: string;
  size: string;
  type: string;
  dataUrl: string;
}

export interface RichImageItem {
  url: string;
  title: string;
  sourceUrl?: string;
}

export interface RichVideoItem {
  id: string;
  title: string;
  channel: string;
  duration?: string;
  thumbnailUrl: string;
  watchUrl: string;
}

export interface RichLocationItem {
  name: string;
  lat: number;
  lon: number;
  osmEmbedUrl: string;
  osmUrl: string;
  googleMapsUrl: string;
}

export interface RichSourceItem {
  title: string;
  url: string;
}

export interface RichContentPayload {
  images?: RichImageItem[];
  videos?: RichVideoItem[];
  locations?: RichLocationItem[];
  sources?: RichSourceItem[];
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
  richContent?: RichContentPayload;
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
  richContent?: RichContentPayload;
  error?: string;
  startedAt: number;
}
