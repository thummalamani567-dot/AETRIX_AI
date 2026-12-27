package com.aetrix.ai.ui.state

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.aetrix.ai.data.local.AetrixPreferences
import com.aetrix.ai.data.model.AppSettings
import com.aetrix.ai.data.model.AssistantMessage
import com.aetrix.ai.data.model.ChatConversation
import com.aetrix.ai.data.model.ChatMessage
import com.aetrix.ai.data.model.CustomAssistant
import com.aetrix.ai.data.model.MessageRole
import com.aetrix.ai.data.model.ProjectItem
import com.aetrix.ai.data.model.ToolHistorySession
import com.aetrix.ai.data.model.UserSession
import com.aetrix.ai.domain.AetrixCatalog
import com.aetrix.ai.network.AetrixApiClient
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.util.UUID

data class AuthUiState(
    val session: UserSession = UserSession(),
    val isSigningIn: Boolean = false,
    val error: String? = null
)

data class ChatUiState(
    val conversations: List<ChatConversation> = emptyList(),
    val activeConversationId: String? = null,
    val inputText: String = "",
    val activeFeatureId: String? = null,
    val isGenerating: Boolean = false,
    val streamingMessageId: String? = null,
    val statusHint: String = "Thinking"
) {
    val activeConversation: ChatConversation?
        get() = conversations.firstOrNull { it.id == activeConversationId }

    val messages: List<ChatMessage>
        get() = activeConversation?.messages.orEmpty()
}

data class CloudUiState(
    val assistants: List<CustomAssistant> = emptyList(),
    val activeAssistant: CustomAssistant? = null,
    val chatMessages: List<AssistantMessage> = emptyList(),
    val isSending: Boolean = false
)

data class ToolsUiState(
    val history: List<ToolHistorySession> = emptyList(),
    val activeToolId: String = "translate",
    val activeSessionId: String? = null,
    val activeMessages: List<ChatMessage> = emptyList(),
    val isSending: Boolean = false
)

class AetrixViewModel(
    private val prefs: AetrixPreferences,
    private val api: AetrixApiClient
) : ViewModel() {

    private val _auth = MutableStateFlow(AuthUiState(session = prefs.loadSession()))
    val auth: StateFlow<AuthUiState> = _auth.asStateFlow()

    private val _chat = MutableStateFlow(ChatUiState())
    val chat: StateFlow<ChatUiState> = _chat.asStateFlow()

    private val _cloud = MutableStateFlow(CloudUiState())
    val cloud: StateFlow<CloudUiState> = _cloud.asStateFlow()

    private val _tools = MutableStateFlow(ToolsUiState())
    val tools: StateFlow<ToolsUiState> = _tools.asStateFlow()

    private val _projects = MutableStateFlow<List<ProjectItem>>(emptyList())
    val projects: StateFlow<List<ProjectItem>> = _projects.asStateFlow()

    private val _settings = MutableStateFlow(prefs.loadSettings())
    val settings: StateFlow<AppSettings> = _settings.asStateFlow()

    private val _toast = MutableStateFlow<String?>(null)
    val toast: StateFlow<String?> = _toast.asStateFlow()

    init {
        loadUserData(_auth.value.session.email)
    }

    private fun currentEmail(): String =
        _auth.value.session.email.ifBlank { "guest@aetrix.ai" }

    private fun loadUserData(email: String) {
        val convs = prefs.loadConversations(email)
        val savedActiveId = prefs.loadActiveConversationId(email)
            ?.takeIf { id -> convs.any { it.id == id } }
        _chat.value = ChatUiState(
            conversations = convs,
            activeConversationId = savedActiveId
        )
        _cloud.value = CloudUiState(assistants = prefs.loadAssistants(email))
        _tools.value = ToolsUiState(history = prefs.loadToolHistory(email))
        _projects.value = prefs.loadProjects(email)
    }

    fun showToast(message: String) {
        if (message.isBlank()) return
        _toast.value = message
    }

    fun consumeToast() {
        _toast.value = null
    }

    // --- Authentication (Google + Guest ONLY) ---

    fun signInAsGuest() {
        val session = UserSession(
            isLoggedIn = true,
            provider = "guest",
            email = "guest@aetrix.ai",
            name = "Guest",
            avatarUri = ""
        )
        prefs.saveSession(session)
        _auth.value = AuthUiState(session = session)
        loadUserData(session.email)
    }

    fun signInWithGoogleSuccess(email: String, displayName: String, photoUrl: String) {
        val session = UserSession(
            isLoggedIn = true,
            provider = "firebase",
            email = email,
            name = displayName.ifBlank { email.substringBefore("@") },
            avatarUri = photoUrl
        )
        prefs.saveSession(session)
        _auth.value = AuthUiState(session = session)
        loadUserData(session.email)
        showToast("Signed in as ${session.name}")
    }

    fun setAuthError(message: String?) {
        _auth.update { it.copy(error = message, isSigningIn = false) }
    }

    fun setAuthLoading(loading: Boolean) {
        _auth.update { it.copy(isSigningIn = loading, error = null) }
    }

    fun updateProfile(name: String, avatarUri: String? = null) {
        val trimmed = name.trim()
        if (trimmed.length < 2) {
            showToast("Display name must be at least 2 characters.")
            return
        }
        val updated = _auth.value.session.copy(
            name = trimmed,
            avatarUri = avatarUri ?: _auth.value.session.avatarUri
        )
        prefs.saveSession(updated)
        _auth.update { it.copy(session = updated) }
        showToast("Profile updated.")
    }

    fun logout() {
        prefs.clearSession()
        val guestReset = UserSession(isLoggedIn = false, provider = "", email = "guest@aetrix.ai", name = "Guest")
        _auth.value = AuthUiState(session = guestReset)
    }

    // --- Home AI Chat ---

    fun updateChatInput(text: String) {
        _chat.update { it.copy(inputText = text) }
    }

    fun selectFeatureChip(featureId: String?) {
        _chat.update {
            it.copy(activeFeatureId = if (it.activeFeatureId == featureId) null else featureId)
        }
    }

    fun startNewChat() {
        _chat.update {
            it.copy(
                activeConversationId = null,
                inputText = "",
                isGenerating = false,
                streamingMessageId = null
            )
        }
        prefs.saveActiveConversationId(currentEmail(), null)
    }

    fun selectConversation(convId: String) {
        _chat.update { it.copy(activeConversationId = convId) }
        prefs.saveActiveConversationId(currentEmail(), convId)
    }

    fun renameConversation(convId: String, newTitle: String) {
        val clean = newTitle.trim()
        if (clean.isBlank()) return
        val updated = _chat.value.conversations.map {
            if (it.id == convId) it.copy(title = clean, updatedAt = System.currentTimeMillis()) else it
        }
        saveConversations(updated)
    }

    fun deleteConversation(convId: String) {
        val updated = _chat.value.conversations.filterNot { it.id == convId }
        val nextActive = if (_chat.value.activeConversationId == convId) null else _chat.value.activeConversationId
        _chat.update { it.copy(activeConversationId = nextActive) }
        prefs.saveActiveConversationId(currentEmail(), nextActive)
        saveConversations(updated)
    }

    fun clearAllConversations() {
        prefs.clearConversations(currentEmail())
        _chat.update {
            it.copy(conversations = emptyList(), activeConversationId = null)
        }
        showToast("Your chat history has been cleared.")
    }

    private fun saveConversations(list: List<ChatConversation>) {
        _chat.update { it.copy(conversations = list) }
        if (!_settings.value.privacyMode || _chat.value.conversations.isNotEmpty()) {
            prefs.saveConversations(currentEmail(), list)
        }
    }

    fun sendChatMessage(overrideText: String? = null) {
        val raw = (overrideText ?: _chat.value.inputText).trim()
        if (raw.isBlank() || _chat.value.isGenerating) return

        val now = System.currentTimeMillis()
        val timeLabel = AetrixCatalog.formatCurrentTime()
        val feature = _chat.value.activeFeatureId?.let { id ->
            AetrixCatalog.HOME_AI_FEATURES.firstOrNull { it.id == id }
        }

        val userMsg = ChatMessage(
            id = "u-${UUID.randomUUID()}",
            role = MessageRole.USER,
            content = raw,
            timestamp = timeLabel
        )
        val assistantMsgId = "a-${UUID.randomUUID()}"
        val placeholderMsg = ChatMessage(
            id = assistantMsgId,
            role = MessageRole.ASSISTANT,
            content = "",
            timestamp = timeLabel
        )

        val currentConv = _chat.value.activeConversation
        val convId = currentConv?.id ?: "conv-$now"
        val baseMessages = currentConv?.messages.orEmpty() + userMsg
        val title = currentConv?.title ?: raw.take(42).let {
            if (raw.length > 42) "$it…" else it
        }

        val newConv = ChatConversation(
            id = convId,
            title = title,
            messages = baseMessages + placeholderMsg,
            updatedAt = now
        )
        val nextConvs = listOf(newConv) + _chat.value.conversations.filterNot { it.id == convId }

        _chat.update {
            it.copy(
                conversations = nextConvs,
                activeConversationId = convId,
                inputText = "",
                isGenerating = true,
                streamingMessageId = assistantMsgId,
                statusHint = "Thinking"
            )
        }
        prefs.saveActiveConversationId(currentEmail(), convId)
        prefs.saveConversations(currentEmail(), nextConvs)

        streamIntoConversation(convId, assistantMsgId, baseMessages, feature?.instruction)
    }

    fun editAndResendMessage(messageId: String, newText: String) {
        val clean = newText.trim()
        val conv = _chat.value.activeConversation ?: return
        if (clean.isBlank() || _chat.value.isGenerating) return

        val idx = conv.messages.indexOfFirst { it.id == messageId }
        if (idx < 0) return

        val truncated = conv.messages.take(idx) + conv.messages[idx].copy(
            content = clean,
            timestamp = AetrixCatalog.formatCurrentTime()
        )
        val assistantMsgId = "a-${UUID.randomUUID()}"
        val updatedConv = conv.copy(
            messages = truncated + ChatMessage(
                id = assistantMsgId,
                role = MessageRole.ASSISTANT,
                content = "",
                timestamp = AetrixCatalog.formatCurrentTime()
            ),
            updatedAt = System.currentTimeMillis()
        )
        val nextConvs = _chat.value.conversations.map { if (it.id == conv.id) updatedConv else it }
        _chat.update {
            it.copy(
                conversations = nextConvs,
                isGenerating = true,
                streamingMessageId = assistantMsgId,
                statusHint = "Updating answer"
            )
        }
        streamIntoConversation(conv.id, assistantMsgId, truncated, null)
    }

    private fun streamIntoConversation(
        convId: String,
        assistantMsgId: String,
        requestHistory: List<ChatMessage>,
        systemInstruction: String?
    ) {
        viewModelScope.launch {
            val buffer = StringBuilder()
            val result = api.streamChat(
                messages = requestHistory,
                customSystemInstruction = systemInstruction,
                onChunk = { delta ->
                    buffer.append(delta)
                    val snapshot = buffer.toString()
                    updateAssistantMessage(convId, assistantMsgId, snapshot, null, false)
                }
            )

            result.onSuccess { streamRes ->
                val finalContent = streamRes.text.ifBlank { buffer.toString() }
                    .ifBlank { "I didn't receive a response. Please try asking again." }
                updateAssistantMessage(convId, assistantMsgId, finalContent, streamRes.richContent, false)
            }.onFailure { err ->
                val friendly = AetrixApiClient.sanitizeUserError(err.message)
                updateAssistantMessage(convId, assistantMsgId, friendly, null, true)
                showToast(friendly)
            }

            _chat.update { it.copy(isGenerating = false, streamingMessageId = null) }
            prefs.saveConversations(currentEmail(), _chat.value.conversations)
        }
    }

    private fun updateAssistantMessage(
        convId: String,
        msgId: String,
        content: String,
        richContent: com.aetrix.ai.data.model.RichContentPayload?,
        isError: Boolean
    ) {
        _chat.update { state ->
            val updatedConvs = state.conversations.map { conv ->
                if (conv.id != convId) conv
                else conv.copy(
                    updatedAt = System.currentTimeMillis(),
                    messages = conv.messages.map { msg ->
                        if (msg.id != msgId) msg
                        else msg.copy(
                            content = content,
                            richContent = richContent ?: msg.richContent,
                            isError = isError
                        )
                    }
                )
            }
            state.copy(conversations = updatedConvs)
        }
    }

    // --- Cloud Custom Assistants ---

    fun saveAssistant(
        editingId: String?,
        name: String,
        role: String,
        tone: String,
        tint: String,
        greeting: String,
        instructions: String
    ) {
        val cleanName = name.trim()
        if (cleanName.isBlank()) {
            showToast("Please enter a name for your assistant.")
            return
        }
        val finalRole = role.trim().ifBlank { "Personal AI Assistant" }
        val finalGreeting = greeting.trim().ifBlank {
            "Hi! I'm $cleanName. How can I help you today?"
        }
        val finalInstructions = instructions.trim().ifBlank {
            "Act as $cleanName, a ${tone.lowercase()} assistant focused on: $finalRole."
        }

        val current = _cloud.value.assistants
        val updated = if (editingId != null) {
            current.map {
                if (it.id == editingId) it.copy(
                    name = cleanName,
                    role = finalRole,
                    tone = tone,
                    tint = tint,
                    greeting = finalGreeting,
                    instructions = finalInstructions
                ) else it
            }
        } else {
            val created = CustomAssistant(
                id = "asst-${System.currentTimeMillis()}",
                name = cleanName,
                role = finalRole,
                tone = tone,
                tint = tint,
                greeting = finalGreeting,
                instructions = finalInstructions,
                createdAt = System.currentTimeMillis()
            )
            listOf(created) + current
        }
        prefs.saveAssistants(currentEmail(), updated)
        val refreshedActive = _cloud.value.activeAssistant?.let { active ->
            updated.firstOrNull { it.id == active.id }
        }
        _cloud.update { it.copy(assistants = updated, activeAssistant = refreshedActive) }
        showToast(if (editingId != null) "Updated \"$cleanName\"." else "Created \"$cleanName\".")
    }

    fun deleteAssistant(assistant: CustomAssistant) {
        val updated = _cloud.value.assistants.filterNot { it.id == assistant.id }
        prefs.saveAssistants(currentEmail(), updated)
        prefs.deleteAssistantChat(currentEmail(), assistant.id)
        val nextActive = if (_cloud.value.activeAssistant?.id == assistant.id) null else _cloud.value.activeAssistant
        _cloud.update {
            it.copy(
                assistants = updated,
                activeAssistant = nextActive,
                chatMessages = if (nextActive == null) emptyList() else it.chatMessages
            )
        }
        showToast("Deleted \"${assistant.name}\".")
    }

    fun openAssistantChat(assistant: CustomAssistant) {
        val saved = prefs.loadAssistantChat(currentEmail(), assistant.id)
        val initial = saved.ifEmpty {
            listOf(
                AssistantMessage(
                    id = "greet-${System.currentTimeMillis()}",
                    role = MessageRole.ASSISTANT,
                    content = assistant.greeting,
                    createdAt = System.currentTimeMillis()
                )
            )
        }
        _cloud.update { it.copy(activeAssistant = assistant, chatMessages = initial) }
    }

    fun closeAssistantChat() {
        _cloud.update { it.copy(activeAssistant = null, chatMessages = emptyList()) }
    }

    fun resetAssistantChat() {
        val active = _cloud.value.activeAssistant ?: return
        val fresh = listOf(
            AssistantMessage(
                id = "greet-${System.currentTimeMillis()}",
                role = MessageRole.ASSISTANT,
                content = active.greeting,
                createdAt = System.currentTimeMillis()
            )
        )
        prefs.saveAssistantChat(currentEmail(), active.id, fresh)
        _cloud.update { it.copy(chatMessages = fresh) }
        showToast("Conversation cleared.")
    }

    fun sendAssistantMessage(text: String) {
        val clean = text.trim()
        val active = _cloud.value.activeAssistant ?: return
        if (clean.isBlank() || _cloud.value.isSending) return

        val userMsg = AssistantMessage(
            id = "u-${System.currentTimeMillis()}",
            role = MessageRole.USER,
            content = clean,
            createdAt = System.currentTimeMillis()
        )
        val history = _cloud.value.chatMessages + userMsg
        prefs.saveAssistantChat(currentEmail(), active.id, history)
        _cloud.update { it.copy(chatMessages = history, isSending = true) }

        val customSystemInstruction = buildString {
            appendLine("Assistant Name: ${active.name}")
            appendLine("Role: ${active.role}")
            appendLine("Preferred Tone: ${active.tone}")
            appendLine("Custom Instructions: ${active.instructions}")
        }

        viewModelScope.launch {
            val chatHistory = history.map {
                ChatMessage(id = it.id, role = it.role, content = it.content, timestamp = "")
            }
            val result = api.streamChat(
                messages = chatHistory,
                customSystemInstruction = customSystemInstruction,
                onChunk = {}
            )
            val replyText = result.fold(
                onSuccess = { it.text.ifBlank { "I'm ready to help—could you rephrase that?" } },
                onFailure = { AetrixApiClient.sanitizeUserError(it.message) }
            )
            val replyMsg = AssistantMessage(
                id = "a-${System.currentTimeMillis()}",
                role = MessageRole.ASSISTANT,
                content = replyText,
                createdAt = System.currentTimeMillis()
            )
            val updated = history + replyMsg
            prefs.saveAssistantChat(currentEmail(), active.id, updated)
            _cloud.update { it.copy(chatMessages = updated, isSending = false) }
        }
    }

    // --- AI Tools & History ---

    fun openTool(toolId: String, sessionId: String? = null) {
        val resolvedSession = sessionId?.let { id ->
            _tools.value.history.firstOrNull { it.id == id }
        } ?: prefs.loadActiveToolConvId(toolId)?.let { id ->
            _tools.value.history.firstOrNull { it.id == id && it.toolId == toolId }
        }
        _tools.update {
            it.copy(
                activeToolId = toolId,
                activeSessionId = resolvedSession?.id,
                activeMessages = resolvedSession?.messages.orEmpty()
            )
        }
    }

    fun startFreshToolSession(toolId: String) {
        prefs.saveActiveToolConvId(toolId, null)
        _tools.update {
            it.copy(activeToolId = toolId, activeSessionId = null, activeMessages = emptyList())
        }
    }

    fun sendToolMessage(toolId: String, userPrompt: String, systemPromptOverride: String? = null) {
        val clean = userPrompt.trim()
        if (clean.isBlank() || _tools.value.isSending) return
        val tool = AetrixCatalog.toolById(toolId)
        val now = System.currentTimeMillis()
        val sessionId = _tools.value.activeSessionId ?: "tool-$toolId-$now"
        val userMsg = ChatMessage(
            id = "tu-${UUID.randomUUID()}",
            role = MessageRole.USER,
            content = clean,
            timestamp = AetrixCatalog.formatCurrentTime()
        )
        val historyBeforeReply = _tools.value.activeMessages + userMsg
        val assistantMsgId = "ta-${UUID.randomUUID()}"
        val withPlaceholder = historyBeforeReply + ChatMessage(
            id = assistantMsgId,
            role = MessageRole.ASSISTANT,
            content = "",
            timestamp = AetrixCatalog.formatCurrentTime()
        )

        _tools.update {
            it.copy(
                activeToolId = toolId,
                activeSessionId = sessionId,
                activeMessages = withPlaceholder,
                isSending = true
            )
        }
        prefs.saveActiveToolConvId(toolId, sessionId)

        viewModelScope.launch {
            val buffer = StringBuilder()
            val result = api.streamChat(
                messages = historyBeforeReply,
                customSystemInstruction = systemPromptOverride ?: tool.systemPrompt,
                onChunk = { chunk ->
                    buffer.append(chunk)
                    val snap = buffer.toString()
                    _tools.update { st ->
                        st.copy(
                            activeMessages = st.activeMessages.map { m ->
                                if (m.id == assistantMsgId) m.copy(content = snap) else m
                            }
                        )
                    }
                }
            )
            val finalContent = result.fold(
                onSuccess = { it.text.ifBlank { buffer.toString() } },
                onFailure = { AetrixApiClient.sanitizeUserError(it.message) }
            )
            val finalMessages = withPlaceholder.map { m ->
                if (m.id == assistantMsgId) m.copy(content = finalContent, isError = result.isFailure) else m
            }
            val title = clean.take(40).let { if (clean.length > 40) "$it…" else it }
            val session = ToolHistorySession(
                id = sessionId,
                toolId = toolId,
                title = title,
                messages = finalMessages,
                updatedAt = System.currentTimeMillis()
            )
            val nextHistory = listOf(session) + _tools.value.history.filterNot { it.id == sessionId }
            prefs.saveToolHistory(currentEmail(), nextHistory)
            _tools.update {
                it.copy(history = nextHistory, activeMessages = finalMessages, isSending = false)
            }
        }
    }

    fun summarizePdfDocument(fileName: String, fileSize: String, extractedText: String) {
        if (_tools.value.isSending) return
        val sessionId = _tools.value.activeSessionId ?: "tool-pdf-${System.currentTimeMillis()}"
        val userMsg = ChatMessage(
            id = "tu-${UUID.randomUUID()}",
            role = MessageRole.USER,
            content = "Summarize document: $fileName ($fileSize)",
            timestamp = AetrixCatalog.formatCurrentTime()
        )
        val base = _tools.value.activeMessages + userMsg
        _tools.update {
            it.copy(activeToolId = "pdf", activeSessionId = sessionId, activeMessages = base, isSending = true)
        }
        viewModelScope.launch {
            val result = api.summarizePdf(fileName, fileSize, extractedText)
            val reply = result.fold(
                onSuccess = { it },
                onFailure = { AetrixApiClient.sanitizeUserError(it.message) }
            )
            val finalMessages = base + ChatMessage(
                id = "ta-${UUID.randomUUID()}",
                role = MessageRole.ASSISTANT,
                content = reply,
                timestamp = AetrixCatalog.formatCurrentTime(),
                isError = result.isFailure
            )
            val session = ToolHistorySession(
                id = sessionId,
                toolId = "pdf",
                title = fileName,
                messages = finalMessages,
                updatedAt = System.currentTimeMillis()
            )
            val nextHistory = listOf(session) + _tools.value.history.filterNot { it.id == sessionId }
            prefs.saveToolHistory(currentEmail(), nextHistory)
            _tools.update {
                it.copy(history = nextHistory, activeMessages = finalMessages, isSending = false)
            }
        }
    }

    fun renameToolSession(sessionId: String, newTitle: String) {
        val clean = newTitle.trim()
        if (clean.isBlank()) return
        val updated = _tools.value.history.map {
            if (it.id == sessionId) it.copy(title = clean, updatedAt = System.currentTimeMillis()) else it
        }
        prefs.saveToolHistory(currentEmail(), updated)
        _tools.update { it.copy(history = updated) }
    }

    fun deleteToolSession(sessionId: String) {
        val updated = _tools.value.history.filterNot { it.id == sessionId }
        prefs.saveToolHistory(currentEmail(), updated)
        _tools.update { it.copy(history = updated) }
    }

    // --- Projects ---

    fun createProject(name: String, category: String, description: String) {
        val cleanName = name.trim()
        if (cleanName.isBlank()) return
        val item = ProjectItem(
            id = "p-${System.currentTimeMillis()}",
            name = cleanName,
            desc = description.trim().ifBlank { "No details specified." },
            category = category,
            updatedAt = AetrixCatalog.formatTodayIso(),
            starred = false
        )
        val updated = listOf(item) + _projects.value
        prefs.saveProjects(currentEmail(), updated)
        _projects.value = updated
        showToast("Project created.")
    }

    fun toggleProjectStar(projectId: String) {
        val updated = _projects.value.map {
            if (it.id == projectId) it.copy(starred = !it.starred) else it
        }
        prefs.saveProjects(currentEmail(), updated)
        _projects.value = updated
    }

    fun deleteProject(projectId: String) {
        val updated = _projects.value.filterNot { it.id == projectId }
        prefs.saveProjects(currentEmail(), updated)
        _projects.value = updated
        showToast("Project removed.")
    }

    // --- Settings ---

    fun updateSettings(transform: (AppSettings) -> AppSettings) {
        val next = transform(_settings.value)
        prefs.saveSettings(next)
        _settings.value = next
    }

    fun exportWorkspaceSummary(): String = prefs.exportWorkspaceSummary(currentEmail())

    fun checkServerHealth() {
        viewModelScope.launch {
            val res = api.checkHealth().getOrNull()
            if (res == null || !res.ok) {
                showToast("Server unreachable. Check URL in Settings.")
            } else if (res.aiConfigured) {
                showToast("Connected — AI service is ready.")
            } else {
                showToast("Server reached, but AI key is not configured.")
            }
        }
    }

    class Factory(
        private val prefs: AetrixPreferences,
        private val api: AetrixApiClient
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return AetrixViewModel(prefs, api) as T
        }
    }
}
