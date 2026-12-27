package com.aetrix.ai.domain

import android.content.Context
import com.aetrix.ai.data.LocalChatStore
import com.aetrix.ai.data.SecureSessionStore
import com.aetrix.ai.network.AetrixApiClient
import com.aetrix.ai.network.SupabaseAuthClient
import com.aetrix.ai.repository.AuthRepository
import com.aetrix.ai.repository.ChatRepository
import com.aetrix.ai.repository.ToolsRepository

class AppContainer(context: Context) {
    private val localChatStore = LocalChatStore(context)
    private val secureSessionStore = SecureSessionStore(context)
    private val supabaseAuthClient = SupabaseAuthClient()
    private val apiClient = AetrixApiClient { localChatStore.getApiBaseUrl() }

    val authRepository = AuthRepository(supabaseAuthClient, secureSessionStore)
    val chatRepository = ChatRepository(apiClient, localChatStore)
    val toolsRepository = ToolsRepository(apiClient)
}
