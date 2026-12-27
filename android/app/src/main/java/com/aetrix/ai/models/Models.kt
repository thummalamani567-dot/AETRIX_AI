package com.aetrix.ai.models

import java.util.UUID

enum class MessageRole {
    USER,
    ASSISTANT
}

data class AuthUser(
    val id: String,
    val email: String,
    val displayName: String,
    val provider: String = "supabase",
    val isGuest: Boolean = false
)

data class AuthSession(
    val accessToken: String,
    val refreshToken: String = "",
    val expiresAtEpochSec: Long = 0L,
    val user: AuthUser
)

data class ChatMessage(
    val id: String = "msg-${UUID.randomUUID()}",
    val role: MessageRole,
    val content: String,
    val timestamp: String,
    val isError: Boolean = false
)

data class Conversation(
    val id: String = "conv-${UUID.randomUUID()}",
    val title: String = "New Chat",
    val messages: List<ChatMessage> = emptyList(),
    val updatedAtMs: Long = System.currentTimeMillis()
)

enum class ToolType(
    val id: String,
    val title: String,
    val description: String
) {
    TRANSLATE(
        id = "translate",
        title = "Translate AI",
        description = "Translate text in 100+ languages"
    ),
    SUMMARIZER(
        id = "summarizer",
        title = "Summarizer AI",
        description = "Summarize any text instantly"
    ),
    CODY(
        id = "cody",
        title = "Cody Helper AI",
        description = "Generate, debug & explain code"
    ),
    RESUME(
        id = "resume",
        title = "Resume AI",
        description = "Create professional resumes"
    ),
    PDF(
        id = "pdf",
        title = "PDF Assistant AI",
        description = "Ask, analyze & summarize PDFs"
    ),
    CODE_GEN(
        id = "code-gen",
        title = "Generate Code AI",
        description = "Generate code in any programming language"
    ),
    STUDY(
        id = "study",
        title = "Study Helper AI",
        description = "Learn, solve & understand better"
    )
}

data class HealthStatus(
    val ok: Boolean,
    val aiConfigured: Boolean,
    val message: String
)

sealed class ApiResult<out T> {
    data class Success<T>(val data: T) : ApiResult<T>()
    data class Error(val message: String, val statusCode: Int = 0) : ApiResult<Nothing>()
}
