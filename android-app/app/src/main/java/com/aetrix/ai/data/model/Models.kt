package com.aetrix.ai.data.model

import com.google.gson.annotations.SerializedName

enum class MessageRole {
    @SerializedName("user")
    USER,

    @SerializedName("assistant")
    ASSISTANT
}

data class RichImageItem(
    val url: String = "",
    val title: String = "",
    val sourceUrl: String? = null
)

data class RichVideoItem(
    val id: String = "",
    val title: String = "",
    val channel: String = "",
    val duration: String? = null,
    val thumbnailUrl: String = "",
    val watchUrl: String = ""
)

data class RichLocationItem(
    val name: String = "",
    val lat: Double = 0.0,
    val lon: Double = 0.0,
    val osmEmbedUrl: String = "",
    val osmUrl: String = "",
    val googleMapsUrl: String = ""
)

data class RichSourceItem(
    val title: String = "",
    val url: String = ""
)

data class RichContentPayload(
    val images: List<RichImageItem>? = null,
    val videos: List<RichVideoItem>? = null,
    val locations: List<RichLocationItem>? = null,
    val sources: List<RichSourceItem>? = null
)

data class ChatMessage(
    val id: String,
    val role: MessageRole,
    val content: String,
    val timestamp: String,
    val richContent: RichContentPayload? = null,
    val isError: Boolean = false
)

data class ChatConversation(
    val id: String,
    val title: String,
    val messages: List<ChatMessage>,
    val updatedAt: Long
)

data class AiFeatureChip(
    val id: String,
    val label: String,
    val description: String,
    val placeholder: String,
    val instruction: String
)

enum class CloudTint(val id: String, val label: String, val hex: Long) {
    BLUE("blue", "Azure", 0xFF0A84FF),
    SKY("sky", "Sky", 0xFF3AA8FF),
    COBALT("cobalt", "Cobalt", 0xFF1E6BFF),
    INDIGO("indigo", "Indigo", 0xFF4B6BFF),
    TEAL("teal", "Ocean", 0xFF18B0D9);

    companion object {
        fun fromId(id: String?): CloudTint =
            entries.firstOrNull { it.id.equals(id, ignoreCase = true) } ?: BLUE
    }
}

data class CustomAssistant(
    val id: String,
    val name: String,
    val role: String,
    val tone: String,
    val tint: String,
    val greeting: String,
    val instructions: String,
    val createdAt: Long
)

data class AssistantMessage(
    val id: String,
    val role: MessageRole,
    val content: String,
    val createdAt: Long
)

data class ToolHistorySession(
    val id: String,
    val toolId: String,
    val title: String,
    val messages: List<ChatMessage>,
    val updatedAt: Long
)

data class ProjectItem(
    val id: String,
    val name: String,
    val desc: String,
    val category: String,
    val updatedAt: String,
    val starred: Boolean = false
)

data class UserSession(
    val isLoggedIn: Boolean = false,
    val provider: String = "",
    val email: String = "guest@aetrix.ai",
    val name: String = "Guest",
    val avatarUri: String = ""
) {
    val isGuest: Boolean
        get() = provider == "guest" || email == "guest@aetrix.ai"

    val isAdmin: Boolean
        get() = isLoggedIn && !isGuest &&
            email.equals("manithummala567@gmail.com", ignoreCase = true)
}

data class NotificationPrefs(
    val push: Boolean = true,
    val email: Boolean = false,
    val sound: Boolean = true,
    val updates: Boolean = true
)

data class AppSettings(
    val notifications: NotificationPrefs = NotificationPrefs(),
    val language: String = "english",
    val privacyMode: Boolean = true,
    val twoFactor: Boolean = false,
    val aiCreativity: Int = 70,
    val backendBaseUrl: String = ""
)
