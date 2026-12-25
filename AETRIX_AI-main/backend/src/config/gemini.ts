import { GoogleGenAI } from "@google/genai";
import { env } from "./env";

let genAIClient: GoogleGenAI | null = null;

/**
 * Lazy initializer for Google GenAI client.
 * Keeps GEMINI_API_KEY strictly on the backend and prevents accidental
 * GCP/Vertex AI ADC credential detection.
 */
export function getGenAI(): GoogleGenAI | null {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "invalid_key" || apiKey === "placeholder") {
    return null;
  }

  if (!genAIClient) {
    // Explicitly delete standard Google Cloud Platform environment variables to prevent
    // @google/genai SDK from detecting GCP environment credentials / Application Default Credentials (ADC)
    // and using Vertex AI or attempting to generate an OAuth Bearer token, which results in
    // ACCESS_TOKEN_TYPE_UNSUPPORTED/401 unauthenticated errors.
    delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
    delete process.env.GOOGLE_GHA_CREDS_PATH;
    delete process.env.GCP_PROJECT;
    delete process.env.GOOGLE_CLOUD_PROJECT;
    delete process.env.GCLOUD_PROJECT;
    delete process.env.GOOGLE_GENAI_USE_VERTEXAI;

    genAIClient = new GoogleGenAI({
      apiKey,
      vertexai: false,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    } as any);
  }

  return genAIClient;
}
