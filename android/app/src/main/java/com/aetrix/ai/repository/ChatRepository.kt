package com.aetrix.ai.repository

import com.aetrix.ai.data.LocalChatStore
import com.aetrix.ai.models.ApiResult
import com.aetrix.ai.models.ChatMessage
import com.aetrix.ai.models.Conversation
import com.aetrix.ai.models.HealthStatus
import com.aetrix.ai.network.AetrixApiClient

class ChatRepository(
    private val apiClient: AetrixApiClient,
    private val localStore: LocalChatStore
) {
    fun loadConversations(): List<Conversation> = localStore.loadConversations()

    fun saveConversations(conversations: List<Conversation>) =
        localStore.saveConversations(conversations)

    fun clearConversations() = localStore.clearConversations()

    fun getApiBaseUrl(): String = localStore.getApiBaseUrl()

    fun setApiBaseUrl(url: String) = localStore.setApiBaseUrl(url)

    suspend fun checkHealth(): ApiResult<HealthStatus> = apiClient.checkHealth()

    suspend fun streamMessage(
        history: List<ChatMessage>,
        customSystemInstruction: String? = null,
        onChunk: (String) -> Unit
    ): ApiResult<String> = apiClient.streamChat(history, customSystemInstruction, onChunk)
}
