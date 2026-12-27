const TECHNICAL_ERROR_PATTERNS = [
  /the page could not be found/i,
  /\bNOT_FOUND\b/i,
  /\b[a-z]{3}\d::[a-z0-9-]+\b/i, // Edge/region deployment IDs like bom1::...
  /<!doctype\s+html|<html\b|<body\b|<head\b/i,
  /\bmissing or insufficient permissions\b/i,
  /\bpermission_denied\b/i,
  /\bfirestore error\b/i,
  /\bresource_exhausted\b/i,
  /\bdeadline_exceeded\b/i,
  /\bapi_key_invalid\b/i,
  /\bgemini_api_key\b/i,
  /\beconnreset\b|\betimedout\b|\benotfound\b|\berofs\b|\beacces\b/i,
  /\/api\/[a-z0-9_/-]+/i,
  /^\s*\{[\s\S]*"error"\s*:/,
  /\bat\s+[\w.]+\s*\([^)]+:\d+:\d+\)/,
  /\bstatus\s*(code)?\s*:?\s*(404|500|502|503|504)\b/i,
];

/**
 * Converts raw technical/API/database error strings into clean user-facing copy.
 * Technical details are logged to console for debugging only.
 */
export function sanitizeUserError(
  rawMessage: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  const text =
    typeof rawMessage === "string"
      ? rawMessage.trim()
      : rawMessage instanceof Error
      ? rawMessage.message.trim()
      : "";

  if (!text) return fallback;

  const isNotFound =
    /the page could not be found/i.test(text) || /\bNOT_FOUND\b/i.test(text);
  const isNetwork =
    /failed to fetch|networkerror|network issue|econnreset|etimedout|enotfound/i.test(
      text
    );
  const isPermission =
    /missing or insufficient permissions|permission_denied/i.test(text);
  const isTechnical = TECHNICAL_ERROR_PATTERNS.some((re) => re.test(text));

  if (isNotFound || isNetwork || isPermission || isTechnical || text.length > 180) {
    console.warn("[Aetrix] Technical error suppressed from UI:", text);
    if (isNotFound) {
      return "This service is temporarily unavailable. Please try again shortly.";
    }
    if (isNetwork) {
      return "Unable to connect right now. Please check your connection and try again.";
    }
    if (isPermission) {
      return "You don't have permission to perform this action.";
    }
    return fallback;
  }

  return text;
}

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
  const serverMsg =
    data && typeof data.error === "string" && data.error.trim()
      ? data.error.trim()
      : "";

  if (
    response.status === 404 ||
    /the page could not be found/i.test(rawText) ||
    /\bNOT_FOUND\b/i.test(rawText)
  ) {
    console.warn("[Aetrix] Endpoint returned 404:", {
      url: response.url,
      status: response.status,
      body: rawText.slice(0, 300),
    });
    return "This service is temporarily unavailable. Please try again shortly.";
  }

  if (serverMsg) {
    return sanitizeUserError(serverMsg, fallback);
  }

  if (rawText.trim()) {
    return sanitizeUserError(rawText, fallback);
  }

  return fallback;
}
