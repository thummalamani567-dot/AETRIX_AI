import { frontendConfig } from "../config/env";

/**
 * Resolves an API path against VITE_API_BASE_URL when configured.
 * In local dev with VITE_API_BASE_URL empty, requests flow through Vite's /api proxy.
 */
export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${frontendConfig.apiBaseUrl}${normalizedPath}`;
}

/**
 * Wrapper around fetch targeting the AETRIX AI backend API.
 */
export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(apiUrl(path), init);
}

export interface ChatPayloadMessage {
  role: string;
  content?: string;
  image?: string;
  imageName?: string;
  images?: string[];
  imageNames?: string[];
  attachments?: unknown[];
  voiceNoteUrl?: string;
}

export async function chatWithAI(
  messages: ChatPayloadMessage[],
  model?: string
): Promise<{ text?: string; error?: string }> {
  const response = await apiFetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, model }),
  });
  return response.json();
}

export async function generateImage(
  prompt: string,
  aspectRatio?: string
): Promise<{ imageUrl?: string; error?: string }> {
  const response = await apiFetch("/api/generate-image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, aspectRatio }),
  });
  return response.json();
}

export async function summarizePdf(payload: {
  pdfName: string;
  pdfSize?: string;
  mockText?: string;
}): Promise<{ summary?: string; error?: string }> {
  const response = await apiFetch("/api/summarize-pdf", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return response.json();
}

export async function checkBackendHealth(): Promise<{
  status: string;
  geminiConfigured?: boolean;
  supabaseConfigured?: boolean;
}> {
  const response = await apiFetch("/api/health");
  return response.json();
}
