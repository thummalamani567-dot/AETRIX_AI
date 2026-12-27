package com.aetrix.ai.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Message
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aetrix.ai.data.model.CloudTint
import com.aetrix.ai.data.model.CustomAssistant
import com.aetrix.ai.data.model.MessageRole
import com.aetrix.ai.domain.AetrixCatalog
import com.aetrix.ai.ui.components.AetrixBottomNav
import com.aetrix.ai.ui.components.AetrixCloudAvatar
import com.aetrix.ai.ui.components.PrimaryTab
import com.aetrix.ai.ui.components.TypingIndicatorDots
import com.aetrix.ai.ui.state.CloudUiState
import com.aetrix.ai.ui.theme.AetrixColors

@Composable
fun CloudScreen(
    cloudState: CloudUiState,
    onSelectTab: (PrimaryTab) -> Unit,
    onSaveAssistant: (
        editingId: String?,
        name: String,
        role: String,
        tone: String,
        tint: String,
        greeting: String,
        instructions: String
    ) -> Unit,
    onDeleteAssistant: (CustomAssistant) -> Unit,
    onOpenChat: (CustomAssistant) -> Unit,
    onCloseChat: () -> Unit,
    onResetChat: () -> Unit,
    onSendChat: (String) -> Unit
) {
    var showEditor by remember { mutableStateOf(false) }
    var editingTarget by remember { mutableStateOf<CustomAssistant?>(null) }
    var deleteTarget by remember { mutableStateOf<CustomAssistant?>(null) }
    var chatDraft by remember { mutableStateOf("") }

    val active = cloudState.activeAssistant
    if (active != null) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(AetrixColors.Background)
                .imePadding()
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(64.dp)
                    .padding(horizontal = 12.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onCloseChat) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = AetrixColors.TextPrimary)
                }
                AetrixCloudAvatar(size = 34.dp, floating = false, tint = CloudTint.fromId(active.tint))
                Spacer(modifier = Modifier.width(10.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(active.name, color = AetrixColors.TextPrimary, fontWeight = FontWeight.SemiBold, fontSize = 15.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text("${active.role} · ${active.tone}", color = AetrixColors.TextMuted, fontSize = 11.5.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                IconButton(onClick = onResetChat) {
                    Icon(Icons.Filled.Refresh, contentDescription = "Reset chat", tint = AetrixColors.TextMuted)
                }
                IconButton(onClick = {
                    editingTarget = active
                    showEditor = true
                }) {
                    Icon(Icons.Filled.Edit, contentDescription = "Edit assistant", tint = AetrixColors.TextMuted)
                }
            }

            LazyColumn(
                modifier = Modifier.weight(1f).fillMaxWidth(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(cloudState.chatMessages, key = { it.id }) { msg ->
                    val isUser = msg.role == MessageRole.USER
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = if (isUser) Arrangement.End else Arrangement.Start
                    ) {
                        if (!isUser) {
                            AetrixCloudAvatar(size = 28.dp, floating = false, tint = CloudTint.fromId(active.tint))
                            Spacer(modifier = Modifier.width(8.dp))
                        }
                        Surface(
                            shape = RoundedCornerShape(18.dp),
                            color = if (isUser) AetrixColors.Primary else AetrixColors.Surface,
                            border = if (isUser) null else BorderStroke(1.dp, AetrixColors.Border),
                            modifier = Modifier.widthIn(max = 290.dp)
                        ) {
                            Text(
                                text = msg.content,
                                color = if (isUser) Color.White else AetrixColors.TextPrimary,
                                fontSize = 14.sp,
                                lineHeight = 20.sp,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                            )
                        }
                    }
                }
                if (cloudState.isSending) {
                    item {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            AetrixCloudAvatar(size = 26.dp, floating = false, tint = CloudTint.fromId(active.tint))
                            TypingIndicatorDots()
                        }
                    }
                }
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = chatDraft,
                    onValueChange = { chatDraft = it },
                    placeholder = { Text("Message ${active.name}...", color = AetrixColors.TextSubtle, fontSize = 14.sp) },
                    singleLine = true,
                    shape = RoundedCornerShape(50),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = AetrixColors.Primary,
                        unfocusedBorderColor = AetrixColors.Border,
                        focusedContainerColor = AetrixColors.Surface,
                        unfocusedContainerColor = AetrixColors.Surface,
                        focusedTextColor = AetrixColors.TextPrimary,
                        unfocusedTextColor = AetrixColors.TextPrimary
                    ),
                    modifier = Modifier.weight(1f)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .clip(CircleShape)
                        .background(if (chatDraft.isNotBlank() && !cloudState.isSending) AetrixColors.Primary else AetrixColors.SurfaceHigh)
                        .clickable(enabled = chatDraft.isNotBlank() && !cloudState.isSending) {
                            onSendChat(chatDraft)
                            chatDraft = ""
                        },
                    contentAlignment = Alignment.Center
                ) {
                    Icon(Icons.Filled.ArrowUpward, contentDescription = "Send", tint = Color.White, modifier = Modifier.size(19.dp))
                }
            }

            AetrixBottomNav(activeTab = PrimaryTab.CLOUD, onSelectTab = {
                if (it == PrimaryTab.CLOUD) onCloseChat() else onSelectTab(it)
            })
        }
    } else {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(Color(0xFF13203A), AetrixColors.Background, AetrixColors.Background)
                    )
                )
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(64.dp)
                    .padding(horizontal = 18.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    AetrixCloudAvatar(size = 32.dp, floating = false)
                    Text("Cloud", color = AetrixColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.SemiBold)
                }
                Button(
                    onClick = {
                        editingTarget = null
                        showEditor = true
                    },
                    shape = RoundedCornerShape(50),
                    colors = ButtonDefaults.buttonColors(containerColor = AetrixColors.Primary),
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp)
                ) {
                    Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("New", fontWeight = FontWeight.SemiBold, fontSize = 13.5.sp)
                }
            }

            if (cloudState.assistants.isEmpty()) {
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .padding(horizontal = 28.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    AetrixCloudAvatar(size = 112.dp, floating = true)
                    Spacer(modifier = Modifier.height(16.dp))
                    Text("Build your own assistant", color = AetrixColors.TextPrimary, fontSize = 24.sp, textAlign = TextAlign.Center)
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        "Create a custom AI helper with its own name, tone, color, and instructions.",
                        color = AetrixColors.TextMuted,
                        fontSize = 14.sp,
                        textAlign = TextAlign.Center
                    )
                    Spacer(modifier = Modifier.height(22.dp))
                    Button(
                        onClick = {
                            editingTarget = null
                            showEditor = true
                        },
                        shape = RoundedCornerShape(50),
                        colors = ButtonDefaults.buttonColors(containerColor = AetrixColors.Primary),
                        modifier = Modifier.height(48.dp)
                    ) {
                        Icon(Icons.Filled.Add, contentDescription = null)
                        Spacer(modifier = Modifier.width(8.dp))
                        Text("Create Assistant", fontWeight = FontWeight.SemiBold)
                    }
                }
            } else {
                LazyColumn(
                    modifier = Modifier.weight(1f),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        Column(modifier = Modifier.padding(bottom = 4.dp)) {
                            Text("Your Assistants", color = AetrixColors.TextPrimary, fontSize = 22.sp, fontWeight = FontWeight.SemiBold)
                            Text("Tap any assistant to start chatting or customize its behavior.", color = AetrixColors.TextMuted, fontSize = 13.sp)
                        }
                    }
                    items(cloudState.assistants, key = { it.id }) { assistant ->
                        Surface(
                            shape = RoundedCornerShape(22.dp),
                            color = AetrixColors.Surface,
                            border = BorderStroke(1.dp, AetrixColors.Border),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                    AetrixCloudAvatar(size = 48.dp, floating = false, tint = CloudTint.fromId(assistant.tint))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(assistant.name, color = AetrixColors.TextPrimary, fontSize = 16.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        Text(assistant.role, color = AetrixColors.TextMuted, fontSize = 12.5.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
                                        Text(assistant.tone, color = AetrixColors.Primary, fontSize = 11.5.sp, fontWeight = FontWeight.Medium)
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = { onOpenChat(assistant) },
                                        shape = RoundedCornerShape(50),
                                        colors = ButtonDefaults.buttonColors(containerColor = AetrixColors.Primary),
                                        modifier = Modifier.weight(1f).height(40.dp)
                                    ) {
                                        Icon(Icons.Filled.Message, contentDescription = null, modifier = Modifier.size(16.dp))
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Text("Chat", fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                                    }
                                    Surface(
                                        shape = CircleShape,
                                        color = AetrixColors.SurfaceHigh,
                                        border = BorderStroke(1.dp, AetrixColors.Border),
                                        modifier = Modifier.size(40.dp).clickable {
                                            editingTarget = assistant
                                            showEditor = true
                                        }
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(Icons.Filled.Edit, contentDescription = "Edit", tint = AetrixColors.TextMuted, modifier = Modifier.size(17.dp))
                                        }
                                    }
                                    Surface(
                                        shape = CircleShape,
                                        color = AetrixColors.SurfaceHigh,
                                        border = BorderStroke(1.dp, AetrixColors.Border),
                                        modifier = Modifier.size(40.dp).clickable { deleteTarget = assistant }
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(Icons.Filled.DeleteOutline, contentDescription = "Delete", tint = AetrixColors.Error, modifier = Modifier.size(17.dp))
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            AetrixBottomNav(activeTab = PrimaryTab.CLOUD, onSelectTab = onSelectTab)
        }
    }

    if (showEditor) {
        AssistantEditorDialog(
            initial = editingTarget,
            onDismiss = { showEditor = false },
            onSave = { name, role, tone, tint, greeting, instructions ->
                onSaveAssistant(editingTarget?.id, name, role, tone, tint, greeting, instructions)
                showEditor = false
            }
        )
    }

    deleteTarget?.let { target ->
        AlertDialog(
            onDismissRequest = { deleteTarget = null },
            containerColor = AetrixColors.SurfaceLow,
            title = { Text("Delete \"${target.name}\"?", color = AetrixColors.TextPrimary) },
            text = { Text("This removes the assistant and its saved chat history on this device.", color = AetrixColors.TextMuted) },
            confirmButton = {
                TextButton(onClick = {
                    onDeleteAssistant(target)
                    deleteTarget = null
                }) {
                    Text("Delete", color = AetrixColors.Error, fontWeight = FontWeight.SemiBold)
                }
            },
            dismissButton = {
                TextButton(onClick = { deleteTarget = null }) {
                    Text("Cancel", color = AetrixColors.TextMuted)
                }
            }
        )
    }
}

@Composable
private fun AssistantEditorDialog(
    initial: CustomAssistant?,
    onDismiss: () -> Unit,
    onSave: (String, String, String, String, String, String) -> Unit
) {
    var name by remember { mutableStateOf(initial?.name.orEmpty()) }
    var role by remember { mutableStateOf(initial?.role.orEmpty()) }
    var tone by remember { mutableStateOf(initial?.tone ?: "Friendly") }
    var tint by remember { mutableStateOf(initial?.tint ?: CloudTint.BLUE.id) }
    var greeting by remember { mutableStateOf(initial?.greeting.orEmpty()) }
    var instructions by remember { mutableStateOf(initial?.instructions.orEmpty()) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = AetrixColors.SurfaceLow,
        title = { Text(if (initial != null) "Edit Assistant" else "Create Assistant", color = AetrixColors.TextPrimary) },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    AetrixCloudAvatar(size = 48.dp, floating = false, tint = CloudTint.fromId(tint))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CloudTint.entries.forEach { option ->
                            val selected = option.id == tint
                            Box(
                                modifier = Modifier
                                    .size(28.dp)
                                    .clip(CircleShape)
                                    .background(Color(option.hex))
                                    .then(if (selected) Modifier.border(2.dp, Color.White, CircleShape) else Modifier)
                                    .clickable { tint = option.id },
                                contentAlignment = Alignment.Center
                            ) {
                                if (selected) Icon(Icons.Filled.Check, contentDescription = null, tint = Color.White, modifier = Modifier.size(14.dp))
                            }
                        }
                    }
                }
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Assistant Name") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = role, onValueChange = { role = it }, label = { Text("Short Role") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    AetrixCatalog.TONE_OPTIONS.forEach { opt ->
                        val active = opt == tone
                        Surface(
                            shape = RoundedCornerShape(50),
                            color = if (active) AetrixColors.Primary else AetrixColors.Surface,
                            border = BorderStroke(1.dp, if (active) AetrixColors.Primary else AetrixColors.Border),
                            modifier = Modifier.clickable { tone = opt }
                        ) {
                            Text(opt, color = if (active) Color.White else AetrixColors.TextMuted, fontSize = 12.sp, modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp))
                        }
                    }
                }
                OutlinedTextField(value = greeting, onValueChange = { greeting = it }, label = { Text("Greeting Message") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = instructions, onValueChange = { instructions = it }, label = { Text("Instructions") }, minLines = 3, modifier = Modifier.fillMaxWidth())
            }
        },
        confirmButton = {
            TextButton(onClick = { onSave(name, role, tone, tint, greeting, instructions) }) {
                Text(if (initial != null) "Save" else "Create", color = AetrixColors.Primary, fontWeight = FontWeight.SemiBold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel", color = AetrixColors.TextMuted)
            }
        }
    )
}
