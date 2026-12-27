package com.aetrix.ai.utils

object ErrorSanitizer {
    private val technicalPatterns = listOf(
        Regex("the page could not be found", RegexOption.IGNORE_CASE),
        Regex("\\bNOT_FOUND\\b", RegexOption.IGNORE_CASE),
        Regex("\\b[a-z]{3}\\d::[a-z0-9-]+\\b", RegexOption.IGNORE_CASE),
        Regex("<!doctype\\s+html|<html\\b|<body\\b", RegexOption.IGNORE_CASE),
        Regex("gemini_api_key", RegexOption.IGNORE_CASE),
        Regex("api_key_invalid", RegexOption.IGNORE_CASE),
        Regex("permission_denied", RegexOption.IGNORE_CASE),
        Regex("resource_exhausted", RegexOption.IGNORE_CASE),
        Regex("econnreset|etimedout|enotfound|econnrefused", RegexOption.IGNORE_CASE)
    )

    fun sanitize(raw: String?, fallback: String = "Unable to complete that right now. Please try again."): String {
        val text = raw?.trim().orEmpty()
        if (text.isEmpty()) return fallback

        if (text.contains("UnknownHostException", ignoreCase = true) ||
            text.contains("Failed to connect", ignoreCase = true) ||
            text.contains("NetworkError", ignoreCase = true)
        ) {
            return "Unable to connect right now. Please check your internet connection."
        }

        if (text.contains("timeout", ignoreCase = true) ||
            text.contains("SocketTimeoutException", ignoreCase = true)
        ) {
            return "The request took too long. Please try again."
        }

        if (technicalPatterns.any { it.containsMatchIn(text) } || text.length > 180) {
            return fallback
        }

        return text
    }

    fun splitStreamEnvelope(raw: String): String {
        val startIdx = raw.indexOf("<<<AETRIX_META>>>")
        return if (startIdx >= 0) raw.substring(0, startIdx).trimEnd() else raw
    }
}
