package com.aetrix.ai.network

import com.aetrix.ai.BuildConfig
import com.aetrix.ai.models.ApiResult
import com.aetrix.ai.models.AuthSession
import com.aetrix.ai.models.AuthUser
import com.aetrix.ai.utils.ErrorSanitizer
import com.google.gson.Gson
import com.google.gson.JsonObject
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException
import java.util.concurrent.TimeUnit

class SupabaseAuthClient {
    private val gson = Gson()
    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()
    private val client = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .build()

    fun isConfigured(): Boolean {
        return BuildConfig.SUPABASE_URL.startsWith("http") && BuildConfig.SUPABASE_ANON_KEY.isNotBlank()
    }

    private fun authUrl(path: String): String {
        return "${BuildConfig.SUPABASE_URL.trimEnd('/')}/auth/v1$path"
    }

    private fun parseAuthError(raw: String, fallback: String): String {
        return try {
            val obj = gson.fromJson(raw, JsonObject::class.java)
            val msg = obj?.get("error_description")?.asString
                ?: obj?.get("msg")?.asString
                ?: obj?.get("message")?.asString
                ?: obj?.get("error")?.asString
            ErrorSanitizer.sanitize(msg, fallback)
        } catch (_: Exception) {
            fallback
        }
    }

    private fun parseSession(raw: String, fallbackEmail: String, fallbackName: String? = null): AuthSession? {
        return try {
            val obj = gson.fromJson(raw, JsonObject::class.java) ?: return null
            val accessToken = obj.get("access_token")?.takeIf { !it.isJsonNull }?.asString ?: return null
            val refreshToken = obj.get("refresh_token")?.takeIf { !it.isJsonNull }?.asString.orEmpty()
            val expiresAt = obj.get("expires_at")?.takeIf { !it.isJsonNull }?.asLong ?: 0L
            val userObj = obj.getAsJsonObject("user")
            val meta = userObj?.getAsJsonObject("user_metadata")
            val id = userObj?.get("id")?.asString ?: "supa-user"
            val email = userObj?.get("email")?.asString ?: fallbackEmail
            val name = meta?.get("full_name")?.asString
                ?: meta?.get("name")?.asString
                ?: fallbackName
                ?: email.substringBefore("@").ifBlank { "Aetrix User" }

            AuthSession(
                accessToken = accessToken,
                refreshToken = refreshToken,
                expiresAtEpochSec = expiresAt,
                user = AuthUser(id = id, email = email, displayName = name, provider = "supabase")
            )
        } catch (_: Exception) {
            null
        }
    }

    suspend fun signInWithEmail(email: String, password: String): ApiResult<AuthSession> =
        withContext(Dispatchers.IO) {
            if (!isConfigured()) {
                return@withContext ApiResult.Error(
                    "Supabase is not configured in local.properties. Continue as Guest or add SUPABASE_URL and SUPABASE_ANON_KEY.",
                    503
                )
            }
            try {
                val payload = JsonObject().apply {
                    addProperty("email", email.trim())
                    addProperty("password", password)
                }
                val request = Request.Builder()
                    .url(authUrl("/token?grant_type=password"))
                    .addHeader("apikey", BuildConfig.SUPABASE_ANON_KEY)
                    .addHeader("Content-Type", "application/json")
                    .post(payload.toString().toRequestBody(jsonMediaType))
                    .build()

                client.newCall(request).execute().use { resp ->
                    val raw = resp.body?.string().orEmpty()
                    if (!resp.isSuccessful) {
                        return@withContext ApiResult.Error(
                            parseAuthError(raw, "Invalid email or password."),
                            resp.code
                        )
                    }
                    val session = parseSession(raw, email.trim())
                        ?: return@withContext ApiResult.Error("Unable to read login session.", 500)
                    ApiResult.Success(session)
                }
            } catch (e: IOException) {
                ApiResult.Error("Unable to reach authentication server. Please check your connection.")
            }
        }

    suspend fun signUpWithEmail(fullName: String, email: String, password: String): ApiResult<AuthSession> =
        withContext(Dispatchers.IO) {
            if (!isConfigured()) {
                return@withContext ApiResult.Error(
                    "Supabase is not configured in local.properties. Continue as Guest or add SUPABASE_URL and SUPABASE_ANON_KEY.",
                    503
                )
            }
            try {
                val payload = JsonObject().apply {
                    addProperty("email", email.trim())
                    addProperty("password", password)
                    add("data", JsonObject().apply {
                        addProperty("full_name", fullName.trim())
                    })
                }
                val request = Request.Builder()
                    .url(authUrl("/signup"))
                    .addHeader("apikey", BuildConfig.SUPABASE_ANON_KEY)
                    .addHeader("Content-Type", "application/json")
                    .post(payload.toString().toRequestBody(jsonMediaType))
                    .build()

                client.newCall(request).execute().use { resp ->
                    val raw = resp.body?.string().orEmpty()
                    if (!resp.isSuccessful) {
                        return@withContext ApiResult.Error(
                            parseAuthError(raw, "Unable to create account right now."),
                            resp.code
                        )
                    }
                    val session = parseSession(raw, email.trim(), fullName.trim())
                    if (session != null) {
                        return@withContext ApiResult.Success(session)
                    }
                    // Email confirmation required by Supabase project settings
                    ApiResult.Error(
                        "Account created! Please check your email to verify your account before signing in.",
                        202
                    )
                }
            } catch (e: IOException) {
                ApiResult.Error("Unable to reach authentication server. Please check your connection.")
            }
        }

    suspend fun signOut(accessToken: String) = withContext(Dispatchers.IO) {
        if (!isConfigured() || accessToken.isBlank() || accessToken.startsWith("guest-")) return@withContext
        try {
            val request = Request.Builder()
                .url(authUrl("/logout"))
                .addHeader("apikey", BuildConfig.SUPABASE_ANON_KEY)
                .addHeader("Authorization", "Bearer $accessToken")
                .post("".toRequestBody(jsonMediaType))
                .build()
            client.newCall(request).execute().close()
        } catch (_: Exception) {
            // Clear local session regardless
        }
    }
}
