package com.aetrix.ai.presentation.screens

import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AddComment
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aetrix.ai.models.ApiResult
import com.aetrix.ai.models.ChatMessage
import com.aetrix.ai.models.Conversation
import com.aetrix.ai.models.MessageRole
import com.aetrix.ai.presentation.components.AetrixLogoBadge
import com.aetrix.ai.presentation.components.AetrixMarkdownText
import com.aetrix.ai.presentation.components.ChatComposer
import com.aetrix.ai.presentation.components.MessageBubble
import com.aetrix.ai.presentation.components.TypingIndicator
import com.aetrix.ai.presentation.theme.AetrixBg
import com.aetrix.ai.presentation.theme.AetrixSurfaceLow
import com.aetrix.ai.presentation.theme.AetrixTextBright
import com.aetrix.ai.presentation.theme.AetrixTextMuted
import com.aetrix.ai.repository.ChatRepository
import com.aetrix.ai.utils.FormatUtils
import kotlinx.coroutines.launch

@Composable
fun ChatScreen(
    chatRepository: ChatRepository,
    activeConversation: Conversation,
    onConversationUpdated: (Conversation) -> Unit,
    onNewChat: () -> Unit
) {
    val context = LocalContext.current
    val clipboard = LocalClipboardManager.current
    val scope = rememberCoroutineScope()
    val listState = rememberLazyListState()

    var inputText by remember { mutableStateOf("") }
    var editingMessageId by remember { mutableStateOf<String?>(null) }
    var isGenerating by remember { mutableStateOf(false) }
    var streamingText by remember { mutableStateOf("") }

    LaunchedEffect(activeConversation.messages.size, streamingText.length) {
        val total = activeConversation.messages.size + if (isGenerating) 1 else 0
        if (total > 0) {
            listState.animateScrollToItem(total - 1)
        }
    }

    fun sendOrEdit() {
        val trimmed = inputText.trim()
        if (trimmed.isEmpty() || isGenerating) return

        val baseMessages = if (editingMessageId != null) {
            val idx = activeConversation.messages.indexOfFirst { it.id == editingMessageId }
            if (idx >= 0) {
                activeConversation.messages.take(idx) + activeConversation.messages[idx].copy(content = trimmed)
            } else {
                activeConversation.messages + ChatMessage(
                    role = MessageRole.USER,
                    content = trimmed,
                    timestamp = FormatUtils.currentTimeLabel()
                )
            }
        } else {
            activeConversation.messages + ChatMessage(
                role = MessageRole.USER,
                content = trimmed,
                timestamp = FormatUtils.currentTimeLabel()
            )
        }

        val updatedTitle = if (activeConversation.messages.isEmpty()) {
            FormatUtils.titleFromMessage(trimmed)
        } else {
            activeConversation.title
        }

        val convAfterUser = activeConversation.copy(
            title = updatedTitle,
            messages = baseMessages,
            updatedAtMs = System.currentTimeMillis()
        )
        onConversationUpdated(convAfterUser)
        inputText = ""
        editingMessageId = null
        isGenerating = true
        streamingText = ""

        scope.launch {
            val result = chatRepository.streamMessage(baseMessages) { partial ->
                streamingText = partial
            }

            val assistantMessage = when (result) {
                is ApiResult.Success -> ChatMessage(
                    role = MessageRole.ASSISTANT,
                    content = result.data,
                    timestamp = FormatUtils.currentTimeLabel()
                )
                is ApiResult.Error -> ChatMessage(
                    role = MessageRole.ASSISTANT,
                    content = result.message,
                    timestamp = FormatUtils.currentTimeLabel(),
                    isError = true
                )
            }

            onConversationUpdated(
                convAfterUser.copy(
                    messages = convAfterUser.messages + assistantMessage,
                    updatedAtMs = System.currentTimeMillis()
                )
            )
            streamingText = ""
            isGenerating = false
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(AetrixBg)
    ) {
        // Top Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(AetrixSurfaceLow)
                .padding(horizontal = 16.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                AetrixLogoBadge(sizeDp = 34)
                Column {
                    Text("Aetrix AI", color = AetrixTextBright, fontWeight = FontWeight.SemiBold, fontSize = 16.sp)
                    Text(
                        activeConversation.title,
                        color = AetrixTextMuted,
                        fontSize = 12.sp,
                        maxLines = 1
                    )
                }
            }
            IconButton(onClick = onNewChat, enabled = !isGenerating) {
                Icon(Icons.Rounded.AddComment, contentDescription = "New chat", tint = AetrixTextBright)
            }
        }

        // Messages List
        if (activeConversation.messages.isEmpty() && !isGenerating) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(horizontal = 24.dp),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    AetrixLogoBadge(sizeDp = 56)
                    Spacer(Modifier.height(16.dp))
                    Text("How can I help you today?", color = AetrixTextBright, fontSize = 22.sp, fontWeight = FontWeight.SemiBold)
                    Spacer(Modifier.height(8.dp))
                    Text("Ask anything in English or Telugu, write code, or explore AI tools.", color = AetrixTextMuted, fontSize = 14.sp)
                }
            }
        } else {
            LazyColumn(
                state = listState,
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                items(activeConversation.messages, key = { it.id }) { msg ->
                    MessageBubble(
                        message = msg,
                        onCopyMessage = { text ->
                            clipboard.setText(AnnotatedString(text))
                            Toast.makeText(context, "Copied", Toast.LENGTH_SHORT).show()
                        },
                        onEditUserMessage = { target ->
                            editingMessageId = target.id
                            inputText = target.content
                        }
                    )
                }

                if (isGenerating) {
                    item(key = "streaming-ai") {
                        if (streamingText.isEmpty()) {
                            TypingIndicator()
                        } else {
                            AetrixMarkdownText(markdown = streamingText)
                        }
                    }
                }
            }
        }

        ChatComposer(
            value = inputText,
            onValueChange = { inputText = it },
            isGenerating = isGenerating,
            editingLabel = if (editingMessageId != null) "Editing" else null,
            onCancelEdit = {
                editingMessageId = null
                inputText = ""
            },
            onVoiceHint = {
                Toast.makeText(context, "Voice input is ready once microphone permission is granted.", Toast.LENGTH_SHORT).show()
            },
            onSend = { sendOrEdit() }
        )
    }
}
