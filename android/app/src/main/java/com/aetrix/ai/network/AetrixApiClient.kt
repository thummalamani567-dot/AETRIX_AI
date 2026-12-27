package com.aetrix.ai.network

import com.aetrix.ai.models.ApiResult
import com.aetrix.ai.models.ChatMessage
import com.aetrix.ai.models.HealthStatus
import com.aetrix.ai.models.MessageRole
import com.aetrix.ai.utils.ErrorSanitizer
import com.google.gson.Gson
import com.google.gson.JsonArray
import com.google.gson.JsonObject
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException
import java.util.concurrent.TimeUnit

class AetrixApiClient(
    private val baseUrlProvider: () -> String
) {
    private val gson = Gson()
    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    private val client = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(65, TimeUnit.SECONDS)
        .writeTimeout(20, TimeUnit.SECONDS)
        .build()

    private fun buildEndpoint(path: String): String {
        val base = baseUrlProvider().trim().trimEnd('/')
        return "$base${if (path.startsWith("/")) path else "/$path"}"
    }

    private fun parseErrorBody(rawBody: String, statusCode: Int): String {
        return try {
            val obj = gson.fromJson(rawBody, JsonObject::class.java)
            val err = obj?.get("error")?.takeIf { !it.isJsonNull }?.asString
            ErrorSanitizer.sanitize(err, defaultErrorForStatus(statusCode))
        } catch (_: Exception) {
            ErrorSanitizer.sanitize(rawBody, defaultErrorForStatus(statusCode))
        }
    }

    private fun defaultErrorForStatus(code: Int): String = when (code) {
        400 -> "Please enter a valid message."
        401, 403 -> "Authentication failed. Please sign in again."
        404 -> "This service is temporarily unavailable."
        429 -> "AI usage limit reached right now. Please wait a moment and try again."
        503 -> "AI service is currently unavailable. Please try again shortly."
        504 -> "The AI took too long to respond. Please try again."
        else -> "Unable to generate a response right now. Please try again."
    }

    suspend fun checkHealth(): ApiResult<HealthStatus> = withContext(Dispatchers.IO) {
        try {
            val request = Request.Builder()
                .url(buildEndpoint("/api/health"))
                .get()
                .build()

            client.newCall(request).execute().use { response ->
                val body = response.body?.string().orEmpty()
                if (!response.isSuccessful) {
                    return@withContext ApiResult.Error(parseErrorBody(body, response.code), response.code)
                }
                val json = gson.fromJson(body, JsonObject::class.java)
                val ok = json?.get("status")?.asString == "ok"
                val aiConfigured = json?.get("aiConfigured")?.asBoolean ?: ok
                val msg = when {
                    ok && aiConfigured -> "Backend online and AI service ready."
                    ok -> "Backend online, but AI API key is not configured on the server."
                    else -> "Backend returned an unexpected health response."
                }
                ApiResult.Success(HealthStatus(ok = ok, aiConfigured = aiConfigured, message = msg))
            }
        } catch (e: IOException) {
            ApiResult.Error(ErrorSanitizer.sanitize(e.message, "Cannot reach the Aetrix backend."))
        } catch (e: Exception) {
            ApiResult.Error(ErrorSanitizer.sanitize(e.message, "Health check failed."))
        }
    }

    /**
     * Streams AI replies from POST /api/chat (text/plain chunks or JSON fallback).
     */
    suspend fun streamChat(
        history: List<ChatMessage>,
        customSystemInstruction: String? = null,
        onChunk: (String) -> Unit
    ): ApiResult<String> = withContext(Dispatchers.IO) {
        try {
            val messagesJson = JsonArray()
            history
                .filter { !it.isError && it.content.isNotBlank() }
                .takeLast(14)
                .forEach { msg ->
                    val item = JsonObject()
                    item.addProperty("role", if (msg.role == MessageRole.USER) "user" else "assistant")
                    item.addProperty("content", msg.content)
                    messagesJson.add(item)
                }

            val payload = JsonObject().apply {
                addProperty("stream", true)
                add("messages", messagesJson)
                if (!customSystemInstruction.isNullOrBlank()) {
                    addProperty("customSystemInstruction", customSystemInstruction)
                }
            }

            val request = Request.Builder()
                .url(buildEndpoint("/api/chat"))
                .post(payload.toString().toRequestBody(jsonMediaType))
                .build()

            client.newCall(request).execute().use { response ->
                val contentType = response.header("Content-Type").orEmpty()

                if (!response.isSuccessful) {
                    val rawErr = response.body?.string().orEmpty()
                    return@withContext ApiResult.Error(
                        parseErrorBody(rawErr, response.code),
                        response.code
                    )
                }

                if (contentType.contains("text/plain", ignoreCase = true)) {
                    val source = response.body?.charStream()
                        ?: return@withContext ApiResult.Error("Empty response from AI server.", 502)

                    val buffer = CharArray(512)
                    val fullRaw = StringBuilder()
                    var read: Int
                    while (source.read(buffer).also { read = it } != -1) {
                        if (read > 0) {
                            fullRaw.append(buffer, 0, read)
                            val visible = ErrorSanitizer.splitStreamEnvelope(fullRaw.toString())
                            onChunk(visible)
                        }
                    }

                    val finalText = ErrorSanitizer.splitStreamEnvelope(fullRaw.toString()).trim()
                    if (finalText.isEmpty()) {
                        return@withContext ApiResult.Error("Unable to get a response right now.", 502)
                    }
                    ApiResult.Success(finalText)
                } else {
                    val rawBody = response.body?.string().orEmpty()
                    val json = gson.fromJson(rawBody, JsonObject::class.java)
                    val text = json?.get("text")?.takeIf { !it.isJsonNull }?.asString?.trim().orEmpty()
                    if (text.isEmpty()) {
                        return@withContext ApiResult.Error(parseErrorBody(rawBody, response.code), response.code)
                    }
                    val visible = ErrorSanitizer.splitStreamEnvelope(text)
                    onChunk(visible)
                    ApiResult.Success(visible)
                }
            }
        } catch (e: IOException) {
            ApiResult.Error(ErrorSanitizer.sanitize(e.message, "Unable to connect right now. Please check your connection."))
        } catch (e: Exception) {
            ApiResult.Error(ErrorSanitizer.sanitize(e.message, "Unable to generate a response right now."))
        }
    }

    suspend fun generateSingleReply(prompt: String, systemInstruction: String? = null): ApiResult<String> =
        withContext(Dispatchers.IO) {
            try {
                val messagesJson = JsonArray().apply {
                    add(JsonObject().apply {
                        addProperty("role", "user")
                        addProperty("content", prompt)
                    })
                }

                val payload = JsonObject().apply {
                    addProperty("stream", false)
                    add("messages", messagesJson)
                    if (!systemInstruction.isNullOrBlank()) {
                        addProperty("customSystemInstruction", systemInstruction)
                    }
                }

                val request = Request.Builder()
                    .url(buildEndpoint("/api/chat"))
                    .post(payload.toString().toRequestBody(jsonMediaType))
                    .build()

                client.newCall(request).execute().use { response ->
                    val rawBody = response.body?.string().orEmpty()
                    if (!response.isSuccessful) {
                        return@withContext ApiResult.Error(parseErrorBody(rawBody, response.code), response.code)
                    }
                    val json = gson.fromJson(rawBody, JsonObject::class.java)
                    val text = json?.get("text")?.takeIf { !it.isJsonNull }?.asString?.trim().orEmpty()
                    if (text.isEmpty()) {
                        return@withContext ApiResult.Error("Unable to get a response right now.", 502)
                    }
                    ApiResult.Success(ErrorSanitizer.splitStreamEnvelope(text))
                }
            } catch (e: IOException) {
                ApiResult.Error(ErrorSanitizer.sanitize(e.message, "Unable to connect right now. Please check your connection."))
            } catch (e: Exception) {
                ApiResult.Error(ErrorSanitizer.sanitize(e.message, "Unable to generate a response right now."))
            }
        }

    suspend fun summarizePdf(
        pdfName: String,
        pdfSize: String,
        extractedText: String
    ): ApiResult<String> = withContext(Dispatchers.IO) {
        try {
            val payload = JsonObject().apply {
                addProperty("pdfName", pdfName)
                addProperty("pdfSize", pdfSize)
                addProperty("mockText", extractedText)
            }

            val request = Request.Builder()
                .url(buildEndpoint("/api/summarize-pdf"))
                .post(payload.toString().toRequestBody(jsonMediaType))
                .build()

            client.newCall(request).execute().use { response ->
                val rawBody = response.body?.string().orEmpty()
                if (!response.isSuccessful) {
                    return@withContext ApiResult.Error(parseErrorBody(rawBody, response.code), response.code)
                }
                val json = gson.fromJson(rawBody, JsonObject::class.java)
                val summary = json?.get("summary")?.takeIf { !it.isJsonNull }?.asString?.trim().orEmpty()
                if (summary.isEmpty()) {
                    return@withContext ApiResult.Error("Unable to summarize this document right now.", 502)
                }
                ApiResult.Success(summary)
            }
        } catch (e: IOException) {
            ApiResult.Error(ErrorSanitizer.sanitize(e.message, "Unable to connect right now."))
        } catch (e: Exception) {
            ApiResult.Error(ErrorSanitizer.sanitize(e.message, "Unable to summarize this document right now."))
        }
    }
}
