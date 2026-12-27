package com.aetrix.ai.presentation.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ChatBubbleOutline
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Logout
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aetrix.ai.models.ApiResult
import com.aetrix.ai.models.AuthUser
import com.aetrix.ai.models.Conversation
import com.aetrix.ai.presentation.theme.AetrixBg
import com.aetrix.ai.presentation.theme.AetrixBlue
import com.aetrix.ai.presentation.theme.AetrixBorder
import com.aetrix.ai.presentation.theme.AetrixContainer
import com.aetrix.ai.presentation.theme.AetrixError
import com.aetrix.ai.presentation.theme.AetrixSuccess
import com.aetrix.ai.presentation.theme.AetrixTextBright
import com.aetrix.ai.presentation.theme.AetrixTextMuted
import com.aetrix.ai.repository.ChatRepository
import kotlinx.coroutines.launch

@Composable
fun HistoryScreen(
    conversations: List<Conversation>,
    onOpenConversation: (Conversation) -> Unit,
    onDeleteConversation: (String) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(AetrixBg)
    ) {
        Column(modifier = Modifier.padding(horizontal = 20.dp, vertical = 18.dp)) {
            Text("Chat History", color = AetrixTextBright, fontSize = 26.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(4.dp))
            Text("${conversations.size} saved conversation(s)", color = AetrixTextMuted, fontSize = 14.sp)
        }

        if (conversations.isEmpty()) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text("No saved conversations yet.", color = AetrixTextMuted)
            }
        } else {
            LazyColumn(
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(conversations, key = { it.id }) { conv ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(AetrixContainer)
                            .border(1.dp, AetrixBorder, RoundedCornerShape(16.dp))
                            .clickable { onOpenConversation(conv) }
                            .padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Icon(Icons.Rounded.ChatBubbleOutline, contentDescription = null, tint = AetrixBlue)
                        Column(modifier = Modifier.weight(1f)) {
                            Text(conv.title, color = AetrixTextBright, fontWeight = FontWeight.Medium, maxLines = 1)
                            Text(
                                "${conv.messages.size} messages",
                                color = AetrixTextMuted,
                                fontSize = 12.sp
                            )
                        }
                        IconButton(onClick = { onDeleteConversation(conv.id) }) {
                            Icon(Icons.Rounded.DeleteOutline, contentDescription = "Delete", tint = AetrixTextMuted)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun AccountScreen(
    user: AuthUser,
    chatRepository: ChatRepository,
    onClearAllHistory: () -> Unit,
    onLogout: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var baseUrl by remember { mutableStateOf(chatRepository.getApiBaseUrl()) }
    var healthMessage by remember { mutableStateOf<String?>(null) }
    var healthOk by remember { mutableStateOf<Boolean?>(null) }
    var checking by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(AetrixBg)
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Account & Settings", color = AetrixTextBright, fontSize = 26.sp, fontWeight = FontWeight.Bold)

        Surface(
            color = AetrixContainer,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, AetrixBorder, RoundedCornerShape(18.dp))
        ) {
            Row(
                modifier = Modifier.padding(16.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(50.dp)
                        .clip(CircleShape)
                        .background(AetrixBlue.copy(alpha = 0.2f)),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(Icons.Rounded.Person, contentDescription = null, tint = AetrixBlue, modifier = Modifier.size(28.dp))
                }
                Column {
                    Text(user.displayName, color = AetrixTextBright, fontWeight = FontWeight.SemiBold, fontSize = 17.sp)
                    Text(user.email, color = AetrixTextMuted, fontSize = 13.sp)
                    Text(
                        if (user.isGuest) "Guest Session" else "Provider: ${user.provider}",
                        color = AetrixBlue,
                        fontSize = 12.sp
                    )
                }
            }
        }

        Surface(
            color = AetrixContainer,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, AetrixBorder, RoundedCornerShape(18.dp))
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Backend Server URL", color = AetrixTextBright, fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
                Text(
                    "Point the Android app to your deployed Aetrix AI Vercel URL. API keys stay strictly on the server.",
                    color = AetrixTextMuted,
                    fontSize = 12.5.sp
                )
                OutlinedTextField(
                    value = baseUrl,
                    onValueChange = { baseUrl = it },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = AetrixBlue,
                        unfocusedBorderColor = AetrixBorder,
                        focusedTextColor = AetrixTextBright,
                        unfocusedTextColor = AetrixTextBright
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
                Button(
                    onClick = {
                        chatRepository.setApiBaseUrl(baseUrl)
                        checking = true
                        healthMessage = null
                        scope.launch {
                            when (val res = chatRepository.checkHealth()) {
                                is ApiResult.Success -> {
                                    healthOk = res.data.ok && res.data.aiConfigured
                                    healthMessage = res.data.message
                                }
                                is ApiResult.Error -> {
                                    healthOk = false
                                    healthMessage = res.message
                                }
                            }
                            checking = false
                        }
                    },
                    enabled = !checking,
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = AetrixBlue),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(if (checking) "Checking..." else "Save & Test Backend")
                }

                if (healthMessage != null) {
                    Text(
                        healthMessage!!,
                        color = if (healthOk == true) AetrixSuccess else AetrixError,
                        fontSize = 13.sp
                    )
                }
            }
        }

        OutlinedButton(
            onClick = onClearAllHistory,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp)
        ) {
            Text("Clear Local Chat History", color = AetrixTextBright)
        }

        Button(
            onClick = onLogout,
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(containerColor = AetrixError.copy(alpha = 0.16f)),
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp)
        ) {
            Icon(Icons.Rounded.Logout, contentDescription = null, tint = AetrixError)
            Spacer(Modifier.size(8.dp))
            Text("Sign Out", color = AetrixError, fontWeight = FontWeight.SemiBold)
        }
    }
}
