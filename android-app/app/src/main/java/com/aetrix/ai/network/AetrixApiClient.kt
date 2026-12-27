package com.aetrix.ai.network

import com.aetrix.ai.data.model.ChatMessage
import com.aetrix.ai.data.model.MessageRole
import com.aetrix.ai.data.model.RichContentPayload
import com.google.gson.Gson
import com.google.gson.JsonObject
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException
import java.util.TimeZone
import java.util.concurrent.TimeUnit

data class ChatStreamResult(
    val text: String,
    val richContent: RichContentPayload? = null
)

data class HealthResult(
    val ok: Boolean,
    val aiConfigured: Boolean
)

/**
 * Native HTTP client connecting to the existing Aetrix AI backend (/api/*).
 * Private API keys are never stored in or sent from the Android client.
 */
class AetrixApiClient(
    private val baseUrlProvider: () -> String
) {
    private val gson = Gson()
    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    private val client = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(90, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

    private fun normalizedBaseUrl(): String {
        val raw = baseUrlProvider().trim().trimEnd('/')
        return raw
    }

    private fun apiUrl(path: String): String {
        val base = normalizedBaseUrl()
        val suffix = if (path.startsWith('/')) path else "/$path"
        return "$base$suffix"
    }

    suspend fun streamChat(
        messages: List<ChatMessage>,
        customSystemInstruction: String? = null,
        onChunk: (String) -> Unit
    ): Result<ChatStreamResult> = withContext(Dispatchers.IO) {
        try {
            val payloadMessages = messages
                .filter { !it.isError && it.content.isNotBlank() }
                .filterNot {
                    it.role == MessageRole.ASSISTANT &&
                        it.content.startsWith("I couldn't complete that right now.")
                }
                .map {
                    mapOf(
                        "role" to if (it.role == MessageRole.USER) "user" else "assistant",
                        "content" to it.content
                    )
                }

            val bodyMap = mutableMapOf<String, Any>(
                "messages" to payloadMessages,
                "stream" to true,
                "timezone" to TimeZone.getDefault().id
            )
            if (!customSystemInstruction.isNullOrBlank()) {
                bodyMap["customSystemInstruction"] = customSystemInstruction
            }

            val request = Request.Builder()
                .url(apiUrl("/api/chat"))
                .post(gson.toJson(bodyMap).toRequestBody(jsonMediaType))
                .header("Accept", "text/plain, application/json")
                .build()

            client.newCall(request).execute().use { response ->
                val contentType = response.header("Content-Type") ?: ""
                val body = response.body ?: return@withContext Result.failure(
                    IOException("Empty response from server.")
                )

                if (!response.isSuccessful) {
                    val errRaw = body.string()
                    val clean = extractCleanError(errRaw, response.code)
                    return@withContext Result.failure(IOException(clean))
                }

                // Non-stream JSON response (e.g. cached or direct answer)
                if (contentType.contains("application/json")) {
                    val raw = body.string()
                    val json = runCatching { gson.fromJson(raw, JsonObject::class.java) }.getOrNull()
                    val text = json?.get("text")?.asString
                        ?: json?.get("response")?.asString
                        ?: ""
                    val rich = json?.get("richContent")?.let {
                        runCatching { gson.fromJson(it, RichContentPayload::class.java) }.getOrNull()
                    }
                    if (text.isNotBlank()) onChunk(text)
                    return@withContext Result.success(ChatStreamResult(text = text, richContent = rich))
                }

                // Streaming text/plain response with optional trailing rich metadata block
                val reader = body.byteStream().bufferedReader(Charsets.UTF_8)
                val fullBuilder = StringBuilder()
                val emittedLength = intArrayOf(0)
                val buffer = CharArray(512)

                while (true) {
                    val count = reader.read(buffer)
                    if (count <= 0) break
                    fullBuilder.append(buffer, 0, count)

                    val accumulated = fullBuilder.toString()
                    val markerIndex = accumulated.indexOf(META_START)
                    val safeEnd = if (markerIndex >= 0) {
                        markerIndex
                    } else {
                        // Hold back only enough characters to avoid splitting META_START
                        val holdBack = META_START.length - 1
                        (accumulated.length - holdBack).coerceAtLeast(emittedLength[0])
                    }

                    if (safeEnd > emittedLength[0]) {
                        val delta = accumulated.substring(emittedLength[0], safeEnd)
                        emittedLength[0] = safeEnd
                        onChunk(delta)
                    }
                }

                val total = fullBuilder.toString()
                val startIdx = total.indexOf(META_START)
                val endIdx = total.indexOf(META_END)
                val visibleText: String
                var richContent: RichContentPayload? = null

                if (startIdx >= 0 && endIdx > startIdx) {
                    visibleText = total.substring(0, startIdx).trimEnd()
                    val metaJson = total.substring(startIdx + META_START.length, endIdx).trim()
                    richContent = runCatching {
                        gson.fromJson(metaJson, RichContentPayload::class.java)
                    }.getOrNull()
                } else {
                    visibleText = total
                    if (emittedLength[0] < total.length) {
                        onChunk(total.substring(emittedLength[0]))
                    }
                }

                Result.success(ChatStreamResult(text = visibleText, richContent = richContent))
            }
        } catch (e: Exception) {
            Result.failure(IOException(sanitizeUserError(e.message)))
        }
    }

    suspend fun summarizePdf(
        pdfName: String,
        pdfSize: String,
        extractedText: String
    ): Result<String> = withContext(Dispatchers.IO) {
        try {
            val payload = mapOf(
                "pdfName" to pdfName,
                "pdfSize" to pdfSize,
                "mockText" to extractedText
            )
            val request = Request.Builder()
                .url(apiUrl("/api/summarize-pdf"))
                .post(gson.toJson(payload).toRequestBody(jsonMediaType))
                .build()

            client.newCall(request).execute().use { response ->
                val raw = response.body?.string().orEmpty()
                if (!response.isSuccessful) {
                    return@withContext Result.failure(
                        IOException(extractCleanError(raw, response.code))
                    )
                }
                val json = runCatching { gson.fromJson(raw, JsonObject::class.java) }.getOrNull()
                val summary = json?.get("summary")?.asString.orEmpty()
                if (summary.isBlank()) {
                    return@withContext Result.failure(IOException("Unable to summarize this document right now."))
                }
                Result.success(summary)
            }
        } catch (e: Exception) {
            Result.failure(IOException(sanitizeUserError(e.message)))
        }
    }

    suspend fun checkHealth(): Result<HealthResult> = withContext(Dispatchers.IO) {
        try {
            val request = Request.Builder()
                .url(apiUrl("/api/health"))
                .get()
                .build()
            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    return@withContext Result.success(HealthResult(ok = false, aiConfigured = false))
                }
                val raw = response.body?.string().orEmpty()
                val json = runCatching { gson.fromJson(raw, JsonObject::class.java) }.getOrNull()
                Result.success(
                    HealthResult(
                        ok = json?.get("status")?.asString == "ok",
                        aiConfigured = json?.get("aiConfigured")?.asBoolean ?: false
                    )
                )
            }
        } catch (_: Exception) {
            Result.success(HealthResult(ok = false, aiConfigured = false))
        }
    }

    private fun extractCleanError(raw: String, statusCode: Int): String {
        val json = runCatching { gson.fromJson(raw, JsonObject::class.java) }.getOrNull()
        val apiMessage = json?.get("error")?.asString
        if (!apiMessage.isNullOrBlank()) {
            return sanitizeUserError(apiMessage)
        }
        return when (statusCode) {
            404 -> "The AI service could not be reached. Please verify the server URL in Settings."
            429 -> "Too many requests right now. Please try again in a moment."
            503 -> "AI service is temporarily unavailable. Please try again shortly."
            else -> "Unable to get a response right now. Please try again."
        }
    }

    companion object {
        private const val META_START = "__AETRIX_META_START__"
        private const val META_END = "__AETRIX_META_END__"

        fun sanitizeUserError(raw: String?): String {
            if (raw.isNullOrBlank()) return "Unable to get a response right now. Please try again."
            val lower = raw.lowercase()
            return when {
                lower.contains("not_found") || lower.contains("bom1::") || lower.contains("<!doctype") ->
                    "Service unavailable right now. Please try again shortly."
                lower.contains("unknownhost") || lower.contains("failed to connect") ->
                    "No connection to the Aetrix AI server. Check your internet or server URL in Settings."
                lower.contains("timeout") ->
                    "The request took too long. Please try again."
                else -> raw.take(180)
            }
        }
    }
}
