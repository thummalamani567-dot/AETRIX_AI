package com.aetrix.ai.data.local

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import com.aetrix.ai.BuildConfig
import com.aetrix.ai.data.model.AppSettings
import com.aetrix.ai.data.model.AssistantMessage
import com.aetrix.ai.data.model.ChatConversation
import com.aetrix.ai.data.model.CustomAssistant
import com.aetrix.ai.data.model.ProjectItem
import com.aetrix.ai.data.model.ToolHistorySession
import com.aetrix.ai.data.model.UserSession
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken

/**
 * Native Android persistence replacing browser localStorage.
 * Auth session state uses EncryptedSharedPreferences; workspace records use app SharedPreferences.
 */
class AetrixPreferences(context: Context) {

    private val gson = Gson()
    private val appPrefs: SharedPreferences =
        context.getSharedPreferences(APP_PREFS_NAME, Context.MODE_PRIVATE)

    private val securePrefs: SharedPreferences = createSecurePrefs(context)

    private fun createSecurePrefs(context: Context): SharedPreferences {
        return try {
            val masterKey = MasterKey.Builder(context)
                .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
                .build()
            EncryptedSharedPreferences.create(
                context,
                SECURE_PREFS_NAME,
                masterKey,
                EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
                EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
            )
        } catch (_: Exception) {
            // Fallback for emulators or devices with broken keystore implementations
            context.getSharedPreferences(SECURE_PREFS_FALLBACK_NAME, Context.MODE_PRIVATE)
        }
    }

    // --- Auth & Session ---

    fun loadSession(): UserSession {
        val loggedIn = securePrefs.getBoolean(KEY_IS_LOGGED_IN, false)
        val provider = securePrefs.getString(KEY_AUTH_PROVIDER, "") ?: ""
        val email = securePrefs.getString(KEY_USER_EMAIL, "guest@aetrix.ai") ?: "guest@aetrix.ai"
        val name = securePrefs.getString(KEY_USER_NAME, "Guest") ?: "Guest"
        val avatar = securePrefs.getString(KEY_USER_AVATAR, "") ?: ""
        return UserSession(
            isLoggedIn = loggedIn,
            provider = provider,
            email = email,
            name = name,
            avatarUri = avatar
        )
    }

    fun saveSession(session: UserSession) {
        securePrefs.edit()
            .putBoolean(KEY_IS_LOGGED_IN, session.isLoggedIn)
            .putString(KEY_AUTH_PROVIDER, session.provider)
            .putString(KEY_USER_EMAIL, session.email)
            .putString(KEY_USER_NAME, session.name)
            .putString(KEY_USER_AVATAR, session.avatarUri)
            .apply()
    }

    fun clearSession() {
        securePrefs.edit()
            .remove(KEY_IS_LOGGED_IN)
            .remove(KEY_AUTH_PROVIDER)
            .remove(KEY_USER_EMAIL)
            .remove(KEY_USER_NAME)
            .remove(KEY_USER_AVATAR)
            .apply()
    }

    // --- Conversations (Home AI Chat) ---

    private fun conversationsKey(email: String) =
        "aetrix_conversations_${email.ifBlank { "guest" }}"

    private fun activeConvKey(email: String) =
        "aetrix_active_conv_${email.ifBlank { "guest" }}"

    fun loadConversations(email: String): List<ChatConversation> {
        val raw = appPrefs.getString(conversationsKey(email), null) ?: return emptyList()
        return runCatching {
            val type = object : TypeToken<List<ChatConversation>>() {}.type
            gson.fromJson<List<ChatConversation>>(raw, type) ?: emptyList()
        }.getOrDefault(emptyList())
    }

    fun saveConversations(email: String, conversations: List<ChatConversation>) {
        appPrefs.edit().putString(conversationsKey(email), gson.toJson(conversations)).apply()
    }

    fun clearConversations(email: String) {
        appPrefs.edit()
            .remove(conversationsKey(email))
            .remove(activeConvKey(email))
            .apply()
    }

    fun loadActiveConversationId(email: String): String? =
        appPrefs.getString(activeConvKey(email), null)

    fun saveActiveConversationId(email: String, id: String?) {
        val editor = appPrefs.edit()
        if (id == null) editor.remove(activeConvKey(email))
        else editor.putString(activeConvKey(email), id)
        editor.apply()
    }

    // --- Cloud Custom Assistants ---

    private fun assistantsKey(email: String) =
        "aetrix_custom_assistants_${email.ifBlank { "guest" }}"

    private fun assistantChatKey(email: String, assistantId: String) =
        "aetrix_assistant_chat_${email.ifBlank { "guest" }}_$assistantId"

    fun loadAssistants(email: String): List<CustomAssistant> {
        val raw = appPrefs.getString(assistantsKey(email), null) ?: return emptyList()
        return runCatching {
            val type = object : TypeToken<List<CustomAssistant>>() {}.type
            gson.fromJson<List<CustomAssistant>>(raw, type) ?: emptyList()
        }.getOrDefault(emptyList())
    }

    fun saveAssistants(email: String, list: List<CustomAssistant>) {
        appPrefs.edit().putString(assistantsKey(email), gson.toJson(list)).apply()
    }

    fun loadAssistantChat(email: String, assistantId: String): List<AssistantMessage> {
        val raw = appPrefs.getString(assistantChatKey(email, assistantId), null) ?: return emptyList()
        return runCatching {
            val type = object : TypeToken<List<AssistantMessage>>() {}.type
            gson.fromJson<List<AssistantMessage>>(raw, type) ?: emptyList()
        }.getOrDefault(emptyList())
    }

    fun saveAssistantChat(email: String, assistantId: String, messages: List<AssistantMessage>) {
        appPrefs.edit().putString(assistantChatKey(email, assistantId), gson.toJson(messages)).apply()
    }

    fun deleteAssistantChat(email: String, assistantId: String) {
        appPrefs.edit().remove(assistantChatKey(email, assistantId)).apply()
    }

    // --- Tool History ---

    private fun toolHistoryKey(email: String) =
        "aetrix_features_history_${email.ifBlank { "guest" }}"

    fun loadToolHistory(email: String): List<ToolHistorySession> {
        val raw = appPrefs.getString(toolHistoryKey(email), null) ?: return emptyList()
        return runCatching {
            val type = object : TypeToken<List<ToolHistorySession>>() {}.type
            gson.fromJson<List<ToolHistorySession>>(raw, type) ?: emptyList()
        }.getOrDefault(emptyList())
    }

    fun saveToolHistory(email: String, sessions: List<ToolHistorySession>) {
        appPrefs.edit().putString(toolHistoryKey(email), gson.toJson(sessions)).apply()
    }

    fun loadActiveToolConvId(toolId: String): String? =
        appPrefs.getString("aetrix_active_conv_$toolId", null)

    fun saveActiveToolConvId(toolId: String, convId: String?) {
        val editor = appPrefs.edit()
        if (convId == null) editor.remove("aetrix_active_conv_$toolId")
        else editor.putString("aetrix_active_conv_$toolId", convId)
        editor.apply()
    }

    // --- Projects ---

    private fun projectsKey(email: String) =
        "aetrix_projects_${email.ifBlank { "guest@aetrix.ai" }}"

    fun loadProjects(email: String): List<ProjectItem> {
        val raw = appPrefs.getString(projectsKey(email), null) ?: return emptyList()
        return runCatching {
            val type = object : TypeToken<List<ProjectItem>>() {}.type
            gson.fromJson<List<ProjectItem>>(raw, type) ?: emptyList()
        }.getOrDefault(emptyList())
    }

    fun saveProjects(email: String, projects: List<ProjectItem>) {
        appPrefs.edit().putString(projectsKey(email), gson.toJson(projects)).apply()
    }

    // --- Settings ---

    fun loadSettings(): AppSettings {
        val raw = appPrefs.getString(KEY_SETTINGS, null)
        val parsed = raw?.let {
            runCatching { gson.fromJson(it, AppSettings::class.java) }.getOrNull()
        } ?: AppSettings()
        return parsed.copy(
            backendBaseUrl = parsed.backendBaseUrl.ifBlank { BuildConfig.AETRIX_API_BASE_URL }
        )
    }

    fun saveSettings(settings: AppSettings) {
        appPrefs.edit().putString(KEY_SETTINGS, gson.toJson(settings)).apply()
    }

    fun exportWorkspaceSummary(email: String): String {
        val convs = loadConversations(email).size
        val assistants = loadAssistants(email).size
        val projects = loadProjects(email).size
        val toolSessions = loadToolHistory(email).size
        return "Chats: $convs, Cloud Assistants: $assistants, Projects: $projects, Tool Sessions: $toolSessions"
    }

    companion object {
        private const val APP_PREFS_NAME = "aetrix_app_prefs"
        private const val SECURE_PREFS_NAME = "aetrix_secure_prefs"
        private const val SECURE_PREFS_FALLBACK_NAME = "aetrix_secure_prefs_fallback"

        private const val KEY_IS_LOGGED_IN = "aetrix_is_logged_in"
        private const val KEY_AUTH_PROVIDER = "aetrix_auth_provider"
        private const val KEY_USER_EMAIL = "aetrix_user_email"
        private const val KEY_USER_NAME = "aetrix_user_name"
        private const val KEY_USER_AVATAR = "aetrix_user_avatar"
        private const val KEY_SETTINGS = "aetrix_settings"
    }
}
