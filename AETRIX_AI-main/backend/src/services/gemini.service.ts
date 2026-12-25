import { getGenAI } from "../config/gemini";
import {
  AETRIX_SYSTEM_INSTRUCTION,
  PDF_SUMMARIZER_SYSTEM_INSTRUCTION,
  buildDateContextMessage,
  getCurrentISTDateTime,
} from "../config/prompts";

export interface ChatAttachmentInput {
  name: string;
  type: string;
  size?: string;
  dataUrl: string;
}

export interface ChatMessageInput {
  role: string;
  content?: string;
  image?: string;
  images?: string[];
  attachments?: ChatAttachmentInput[];
  voiceNoteUrl?: string;
}

/**
 * Automatically retries generateContent calls with exponential backoff and model fallbacks
 * to handle temporary 503 (UNAVAILABLE) or 429 (RESOURCE_EXHAUSTED) spikes gracefully.
 */
async function generateContentWithRetry(
  ai: any,
  params: { model: string; contents: any; config?: any },
  maxRetries = 3
) {
  let attempt = 0;
  let currentModel = params.model;

  // Define fallback paths for different types of models
  const textFallbacks = [
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
    "gemini-3.1-pro-preview",
    "gemini-flash-latest",
  ];
  const imageFallbacks = [
    "gemini-3.1-flash-lite-image",
    "gemini-3.1-flash-image",
    "gemini-3-pro-image",
  ];

  while (attempt <= maxRetries) {
    try {
      console.log(
        `[Gemini API] Requesting ${currentModel} (Attempt ${attempt + 1}/${maxRetries + 1})...`
      );
      const response = await ai.models.generateContent({
        ...params,
        model: currentModel,
      });
      return response;
    } catch (err: any) {
      const errMsg = err.message || "";
      const is503OrRateLimit =
        errMsg.includes("503") ||
        errMsg.includes("UNAVAILABLE") ||
        errMsg.includes("RESOURCE_EXHAUSTED") ||
        err.status === 503 ||
        err.status === 429;

      if (is503OrRateLimit && attempt < maxRetries) {
        attempt++;

        const isImageModel =
          currentModel.includes("image") || currentModel.includes("veo");
        const fallbackChain = isImageModel ? imageFallbacks : textFallbacks;

        const idx = fallbackChain.indexOf(currentModel);
        if (idx !== -1) {
          currentModel = fallbackChain[(idx + 1) % fallbackChain.length];
        } else {
          currentModel = fallbackChain[0];
        }

        const delay = attempt * 1200;
        console.warn(
          `[Gemini API] Busy status (503/429) on ${params.model}. Retrying with ${currentModel} in ${delay}ms... Details: ${errMsg.replace(/error/gi, "err")}`
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      } else {
        throw err;
      }
    }
  }
}

export async function generateChatResponse(
  messages: ChatMessageInput[],
  model?: string
): Promise<string | undefined> {
  const ai = getGenAI();
  if (!ai) {
    throw new Error(
      "GEMINI_API_KEY is not defined. Please check your backend environment variables."
    );
  }

  const selectedModel =
    model === "gemini-pro" ? "gemini-3.1-pro-preview" : "gemini-3.5-flash";
  const currentDateTime = getCurrentISTDateTime();

  // Map existing message format to Gemini's contents format
  const contents = messages.map((m) => {
    const role = m.role === "user" ? "user" : "model";
    const parts: any[] = [];

    if (m.content) {
      parts.push({ text: m.content });
    } else if (m.image || (m.images && m.images.length > 0)) {
      parts.push({
        text: "Please describe or analyze the provided images/media.",
      });
    } else {
      parts.push({ text: "" });
    }

    if (m.image) {
      const matches = m.image.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        parts.push({
          inlineData: {
            mimeType: matches[1],
            data: matches[2],
          },
        });
      }
    }

    if (m.images && Array.isArray(m.images)) {
      m.images.forEach((img) => {
        const matches = img.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          parts.push({
            inlineData: {
              mimeType: matches[1],
              data: matches[2],
            },
          });
        }
      });
    }

    if (m.attachments && Array.isArray(m.attachments)) {
      m.attachments.forEach((att) => {
        if (
          att.type.startsWith("text/") ||
          att.name.endsWith(".txt") ||
          att.name.endsWith(".csv") ||
          att.name.endsWith(".json") ||
          att.name.endsWith(".xml")
        ) {
          try {
            const matches = att.dataUrl.match(/^data:.*?;base64,(.+)$/);
            if (matches && matches[1]) {
              const textContent = Buffer.from(matches[1], "base64").toString(
                "utf-8"
              );
              parts.push({
                text: `\n[Attached File Context: "${att.name}"]\n${textContent}\n`,
              });
            }
          } catch (e) {
            console.error("Failed to decode text attachment", e);
          }
        } else {
          parts.push({
            text: `\n[User attached file: "${att.name}" (Type: ${att.type}, Size: ${att.size})]\n`,
          });
        }
      });
    }

    if (m.voiceNoteUrl) {
      const matches = m.voiceNoteUrl.match(
        /^data:(audio\/[a-zA-Z0-9+]+);base64,(.+)$/
      );
      if (matches && matches.length === 3) {
        parts.push({
          inlineData: {
            mimeType: matches[1],
            data: matches[2],
          },
        });
      }
    }

    return { role, parts };
  });

  contents.unshift({
    role: "user",
    parts: [{ text: buildDateContextMessage(currentDateTime) }],
  });

  const response = await generateContentWithRetry(ai, {
    model: selectedModel,
    contents,
    config: {
      systemInstruction: AETRIX_SYSTEM_INSTRUCTION,
    },
  });

  return response?.text;
}

export async function generateImageFromPrompt(
  prompt: string,
  aspectRatio?: string
): Promise<string> {
  const ai = getGenAI();
  if (!ai) {
    throw new Error(
      "GEMINI_API_KEY is not defined. Please check your backend environment variables."
    );
  }

  const response = await generateContentWithRetry(ai, {
    model: "gemini-3.1-flash-lite-image",
    contents: {
      parts: [{ text: prompt }],
    },
    config: {
      imageConfig: {
        aspectRatio: aspectRatio || "1:1",
      },
    },
  });

  let imageUrl = "";
  for (const part of response?.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      imageUrl = `data:image/png;base64,${part.inlineData.data}`;
      break;
    }
  }

  if (!imageUrl) {
    throw new Error("No image data returned from Gemini.");
  }

  return imageUrl;
}

export async function summarizePdfDocument(
  pdfName: string,
  pdfSize?: string,
  mockText?: string
): Promise<string | undefined> {
  const ai = getGenAI();
  if (!ai) {
    throw new Error(
      "GEMINI_API_KEY is not defined. Please check your backend environment variables."
    );
  }

  const summaryPrompt = `Please summarize this document: "${pdfName}" (Size: ${pdfSize}). Key extractable content or description: ${
    mockText ||
    "This is a machine learning blueprint outlining core neural activation pathways and futuristic server-side structures."
  }`;

  const response = await generateContentWithRetry(ai, {
    model: "gemini-3.5-flash",
    contents: summaryPrompt,
    config: {
      systemInstruction: PDF_SUMMARIZER_SYSTEM_INSTRUCTION,
    },
  });

  return response?.text;
}
