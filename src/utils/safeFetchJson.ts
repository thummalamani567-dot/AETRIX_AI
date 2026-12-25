export async function readJsonResponse<T = any>(
  response: Response
): Promise<{ data: T | null; rawText: string }> {
  const rawText = await response.text();
  if (!rawText) {
    return { data: null, rawText: "" };
  }
  try {
    return { data: JSON.parse(rawText) as T, rawText };
  } catch {
    return { data: null, rawText };
  }
}

export function extractApiError(
  response: Response,
  data: any,
  rawText: string,
  fallback = "Unable to get a response right now."
): string {
  if (data && typeof data.error === "string" && data.error.trim()) {
    return data.error;
  }
  if (
    response.status === 404 ||
    rawText.toLowerCase().includes("the page could not be found")
  ) {
    return "The AI service route (/api/chat) was not found on this deployment. Please redeploy after adding the API functions and setting GEMINI_API_KEY.";
  }
  if (rawText.trim()) {
    return rawText.trim().slice(0, 180);
  }
  return fallback;
}
