package com.aetrix.ai.data

import android.content.Context
import com.aetrix.ai.BuildConfig
import com.aetrix.ai.models.Conversation
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken

class LocalChatStore(context: Context) {
    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private val gson = Gson()

    fun loadConversations(): List<Conversation> {
        val raw = prefs.getString(KEY_CONVERSATIONS, null) ?: return emptyList()
        return try {
            val type = object : TypeToken<List<Conversation>>() {}.type
            val list: List<Conversation>? = gson.fromJson(raw, type)
            list?.sortedByDescending { it.updatedAtMs } ?: emptyList()
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveConversations(conversations: List<Conversation>) {
        val trimmed = conversations.sortedByDescending { it.updatedAtMs }.take(50)
        prefs.edit().putString(KEY_CONVERSATIONS, gson.toJson(trimmed)).apply()
    }

    fun clearConversations() {
        prefs.edit().remove(KEY_CONVERSATIONS).apply()
    }

    fun getApiBaseUrl(): String {
        return prefs.getString(KEY_API_BASE_URL, null)
            ?.trim()
            ?.trimEnd('/')
            ?.ifEmpty { BuildConfig.API_BASE_URL.trimEnd('/') }
            ?: BuildConfig.API_BASE_URL.trimEnd('/')
    }

    fun setApiBaseUrl(url: String) {
        prefs.edit().putString(KEY_API_BASE_URL, url.trim().trimEnd('/')).apply()
    }

    companion object {
        private const val PREFS_NAME = "aetrix_local_store"
        private const val KEY_CONVERSATIONS = "conversations_v1"
        private const val KEY_API_BASE_URL = "api_base_url"
    }
}
