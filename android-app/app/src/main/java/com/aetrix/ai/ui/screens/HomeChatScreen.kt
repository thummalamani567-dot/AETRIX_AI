package com.aetrix.ai.ui.screens

import android.app.Activity
import android.content.Intent
import android.speech.RecognizerIntent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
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
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.Apps
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.EditNote
import androidx.compose.material.icons.filled.Folder
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.SelectAll
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aetrix.ai.data.model.ChatConversation
import com.aetrix.ai.data.model.ChatMessage
import com.aetrix.ai.data.model.MessageRole
import com.aetrix.ai.data.model.UserSession
import com.aetrix.ai.domain.AetrixCatalog
import com.aetrix.ai.ui.components.AetrixBottomNav
import com.aetrix.ai.ui.components.AetrixChatComposer
import com.aetrix.ai.ui.components.AetrixCloudAvatar
import com.aetrix.ai.ui.components.AetrixWordmark
import com.aetrix.ai.ui.components.MarkdownTextBlock
import com.aetrix.ai.ui.components.PrimaryTab
import com.aetrix.ai.ui.components.RichContentSection
import com.aetrix.ai.ui.components.TypingIndicatorDots
import com.aetrix.ai.ui.state.ChatUiState
import com.aetrix.ai.ui.theme.AetrixColors
import kotlinx.coroutines.launch

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun HomeChatScreen(
    chatState: ChatUiState,
    session: UserSession,
    onInputChange: (String) -> Unit,
    onSendMessage: () -> Unit,
    onEditAndResend: (messageId: String, newText: String) -> Unit,
    onSelectFeature: (String?) -> Unit,
    onNewChat: () -> Unit,
    onSelectConversation: (String) -> Unit,
    onRenameConversation: (String, String) -> Unit,
    onDeleteConversation: (String) -> Unit,
    onSelectTab: (PrimaryTab) -> Unit,
    onOpenTools: () -> Unit,
    onOpenProjects: () -> Unit,
    onOpenProfile: () -> Unit,
    onOpenSettings: () -> Unit,
    onOpenApiHubAdmin: () -> Unit,
    onOpenLogin: () -> Unit,
    onToast: (String) -> Unit
) {
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    val listState = rememberLazyListState()
    val clipboard = LocalClipboardManager.current

    var historySearch by remember { mutableStateOf("") }
    var menuMessage by remember { mutableStateOf<ChatMessage?>(null) }
    var editingMessage by remember { mutableStateOf<ChatMessage?>(null) }
    var editBuffer by remember { mutableStateOf("") }
    var selectTextContent by remember { mutableStateOf<String?>(null) }
    var renamingConv by remember { mutableStateOf<ChatConversation?>(null) }
    var renameBuffer by remember { mutableStateOf("") }

    val voiceLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            val spoken = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
            if (!spoken.isNullOrBlank()) {
                val merged = if (chatState.inputText.isBlank()) spoken else "${chatState.inputText} $spoken"
                onInputChange(merged)
            }
        }
    }

    val startVoiceInput = {
        runCatching {
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_PROMPT, "Speak to Aetrix AI")
            }
            voiceLauncher.launch(intent)
        }.onFailure {
            onToast("Voice recognition is not available on this device.")
        }
    }

    LaunchedEffect(chatState.messages.size, chatState.messages.lastOrNull()?.content?.length) {
        if (chatState.messages.isNotEmpty()) {
            listState.scrollToItem(chatState.messages.lastIndex)
        }
    }

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                drawerContainerColor = AetrixColors.SurfaceLow,
                drawerContentColor = AetrixColors.TextPrimary,
                modifier = Modifier
                    .fillMaxHeight()
                    .widthIn(max = 310.dp)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(horizontal = 16.dp, vertical = 18.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        AetrixCloudAvatar(size = 34.dp, floating = false)
                        AetrixWordmark(fontSize = 18)
                    }

                    Spacer(modifier = Modifier.height(16.dp))

                    Surface(
                        shape = RoundedCornerShape(50),
                        color = AetrixColors.Primary,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                onNewChat()
                                scope.launch { drawerState.close() }
                            }
                    ) {
                        Row(
                            modifier = Modifier.padding(vertical = 11.dp),
                            horizontalArrangement = Arrangement.Center,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Filled.EditNote, contentDescription = null, tint = Color.White, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("New Chat", color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                        }
                    }

                    Spacer(modifier = Modifier.height(14.dp))

                    DrawerNavRow("AI Tools", Icons.Filled.Apps) {
                        scope.launch { drawerState.close() }
                        onOpenTools()
                    }
                    DrawerNavRow("Projects", Icons.Filled.Folder) {
                        scope.launch { drawerState.close() }
                        onOpenProjects()
                    }
                    if (session.isAdmin) {
                        DrawerNavRow("API Hub (Admin)", Icons.Filled.AdminPanelSettings) {
                            scope.launch { drawerState.close() }
                            onOpenApiHubAdmin()
                        }
                    }

                    Spacer(modifier = Modifier.height(12.dp))
                    HorizontalDivider(color = AetrixColors.Border)
                    Spacer(modifier = Modifier.height(12.dp))

                    OutlinedTextField(
                        value = historySearch,
                        onValueChange = { historySearch = it },
                        placeholder = { Text("Search chats...", fontSize = 13.sp, color = AetrixColors.TextSubtle) },
                        leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null, modifier = Modifier.size(18.dp), tint = AetrixColors.TextSubtle) },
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
                        modifier = Modifier.fillMaxWidth()
                    )

                    Spacer(modifier = Modifier.height(10.dp))
                    Text("History", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = AetrixColors.TextSubtle)
                    Spacer(modifier = Modifier.height(6.dp))

                    val filtered = chatState.conversations.filter {
                        historySearch.isBlank() || it.title.contains(historySearch, ignoreCase = true)
                    }

                    LazyColumn(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        if (filtered.isEmpty()) {
                            item {
                                Text(
                                    "No conversations yet.",
                                    color = AetrixColors.TextSubtle,
                                    fontSize = 12.5.sp,
                                    modifier = Modifier.padding(vertical = 12.dp)
                                )
                            }
                        } else {
                            items(filtered, key = { it.id }) { conv ->
                                val selected = conv.id == chatState.activeConversationId
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(if (selected) AetrixColors.PrimaryContainer else Color.Transparent)
                                        .clickable {
                                            onSelectConversation(conv.id)
                                            scope.launch { drawerState.close() }
                                        }
                                        .padding(horizontal = 10.dp, vertical = 9.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = conv.title,
                                        color = if (selected) Color.White else AetrixColors.TextMuted,
                                        fontSize = 13.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.weight(1f)
                                    )
                                    IconButton(
                                        onClick = {
                                            renamingConv = conv
                                            renameBuffer = conv.title
                                        },
                                        modifier = Modifier.size(28.dp)
                                    ) {
                                        Icon(Icons.Filled.Edit, contentDescription = "Rename", tint = AetrixColors.TextSubtle, modifier = Modifier.size(15.dp))
                                    }
                                    IconButton(
                                        onClick = { onDeleteConversation(conv.id) },
                                        modifier = Modifier.size(28.dp)
                                    ) {
                                        Icon(Icons.Filled.DeleteOutline, contentDescription = "Delete", tint = AetrixColors.TextSubtle, modifier = Modifier.size(15.dp))
                                    }
                                }
                            }
                        }
                    }

                    HorizontalDivider(color = AetrixColors.Border)
                    Spacer(modifier = Modifier.height(8.dp))

                    DrawerNavRow(session.name.ifBlank { "Profile" }, Icons.Filled.Person) {
                        scope.launch { drawerState.close() }
                        if (session.isLoggedIn) onOpenProfile() else onOpenLogin()
                    }
                    DrawerNavRow("Settings", Icons.Filled.Settings) {
                        scope.launch { drawerState.close() }
                        onOpenSettings()
                    }
                }
            }
        }
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(Color(0xFF13203A), AetrixColors.Background, AetrixColors.Background)
                    )
                )
                .imePadding()
        ) {
            // Top bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(60.dp)
                    .padding(horizontal = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                IconButton(onClick = { scope.launch { drawerState.open() } }) {
                    Icon(Icons.Filled.Menu, contentDescription = "Open menu", tint = AetrixColors.TextPrimary)
                }
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    AetrixCloudAvatar(size = 26.dp, floating = false)
                    Text(
                        text = chatState.activeConversation?.title ?: "Aetrix AI",
                        color = AetrixColors.TextPrimary,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 15.5.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.widthIn(max = 200.dp)
                    )
                }
                IconButton(onClick = onNewChat) {
                    Icon(Icons.Filled.EditNote, contentDescription = "New chat", tint = AetrixColors.TextPrimary)
                }
            }

            // Message Area or Empty Welcome
            Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
                if (chatState.messages.isEmpty()) {
                    Column(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(horizontal = 24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center
                    ) {
                        AetrixCloudAvatar(size = 96.dp, floating = true)
                        Spacer(modifier = Modifier.height(14.dp))
                        Text(
                            text = AetrixCatalog.weekdayGreeting(),
                            color = AetrixColors.TextPrimary,
                            fontSize = 26.sp,
                            fontWeight = FontWeight.Normal
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "How can I help you today?",
                            color = AetrixColors.TextMuted,
                            fontSize = 14.5.sp
                        )
                        Spacer(modifier = Modifier.height(26.dp))
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            AetrixCatalog.HOME_AI_FEATURES.forEach { feature ->
                                val selected = chatState.activeFeatureId == feature.id
                                Surface(
                                    shape = RoundedCornerShape(18.dp),
                                    color = if (selected) AetrixColors.PrimaryContainer else AetrixColors.Surface,
                                    border = BorderStroke(
                                        1.dp,
                                        if (selected) AetrixColors.Primary else AetrixColors.Border
                                    ),
                                    modifier = Modifier.clickable { onSelectFeature(feature.id) }
                                ) {
                                    Column(modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)) {
                                        Text(
                                            text = feature.label,
                                            color = if (selected) Color.White else AetrixColors.TextPrimary,
                                            fontSize = 13.sp,
                                            fontWeight = FontWeight.SemiBold
                                        )
                                        Text(
                                            text = feature.description,
                                            color = AetrixColors.TextMuted,
                                            fontSize = 11.5.sp
                                        )
                                    }
                                }
                            }
                        }
                    }
                } else {
                    LazyColumn(
                        state = listState,
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
                        verticalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        items(chatState.messages, key = { it.id }) { msg ->
                            if (msg.role == MessageRole.USER) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.End
                                ) {
                                    Surface(
                                        shape = RoundedCornerShape(20.dp, 20.dp, 6.dp, 20.dp),
                                        color = AetrixColors.Primary,
                                        modifier = Modifier
                                            .widthIn(max = 300.dp)
                                            .combinedClickable(
                                                onClick = {},
                                                onLongClick = { menuMessage = msg }
                                            )
                                    ) {
                                        Text(
                                            text = msg.content,
                                            color = Color.White,
                                            fontSize = 14.5.sp,
                                            lineHeight = 20.sp,
                                            modifier = Modifier.padding(horizontal = 15.dp, vertical = 10.dp)
                                        )
                                    }
                                }
                            } else {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.Start,
                                    verticalAlignment = Alignment.Top
                                ) {
                                    AetrixCloudAvatar(
                                        size = 28.dp,
                                        floating = false,
                                        modifier = Modifier.padding(top = 2.dp)
                                    )
                                    Spacer(modifier = Modifier.width(10.dp))
                                    Column(
                                        modifier = Modifier.weight(1f),
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        if (msg.content.isBlank() && chatState.isGenerating) {
                                            TypingIndicatorDots()
                                        } else {
                                            MarkdownTextBlock(markdown = msg.content)
                                            msg.richContent?.let { RichContentSection(it) }
                                            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                                Row(
                                                    modifier = Modifier
                                                        .clip(RoundedCornerShape(8.dp))
                                                        .clickable {
                                                            clipboard.setText(AnnotatedString(msg.content))
                                                            onToast("Copied response.")
                                                        }
                                                        .padding(vertical = 4.dp, horizontal = 4.dp),
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                                ) {
                                                    Icon(Icons.Filled.ContentCopy, contentDescription = "Copy", tint = AetrixColors.TextSubtle, modifier = Modifier.size(14.dp))
                                                    Text("Copy", color = AetrixColors.TextSubtle, fontSize = 11.5.sp)
                                                }
                                                Row(
                                                    modifier = Modifier
                                                        .clip(RoundedCornerShape(8.dp))
                                                        .clickable { selectTextContent = msg.content }
                                                        .padding(vertical = 4.dp, horizontal = 4.dp),
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                                ) {
                                                    Icon(Icons.Filled.SelectAll, contentDescription = "Select text", tint = AetrixColors.TextSubtle, modifier = Modifier.size(14.dp))
                                                    Text("Select Text", color = AetrixColors.TextSubtle, fontSize = 11.5.sp)
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Active feature badge
            val activeFeature = chatState.activeFeatureId?.let { id ->
                AetrixCatalog.HOME_AI_FEATURES.firstOrNull { it.id == id }
            }
            if (activeFeature != null) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Surface(
                        shape = RoundedCornerShape(50),
                        color = AetrixColors.PrimaryContainer,
                        border = BorderStroke(1.dp, AetrixColors.Primary),
                        modifier = Modifier.clickable { onSelectFeature(null) }
                    ) {
                        Text(
                            text = "${activeFeature.label}  ✕",
                            color = Color.White,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp)
                        )
                    }
                }
            }

            // Composer (with intentionally disabled Plus (+) button on left)
            Box(modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)) {
                AetrixChatComposer(
                    text = chatState.inputText,
                    onTextChange = onInputChange,
                    placeholder = activeFeature?.placeholder ?: "Ask Aetrix AI...",
                    isBusy = chatState.isGenerating,
                    onSend = onSendMessage,
                    onVoiceClick = startVoiceInput,
                    showDisabledPlus = true
                )
            }

            AetrixBottomNav(activeTab = PrimaryTab.HOME, onSelectTab = onSelectTab)
        }
    }

    // Long-press User Message Actions Dialog
    menuMessage?.let { target ->
        AlertDialog(
            onDismissRequest = { menuMessage = null },
            containerColor = AetrixColors.SurfaceLow,
            title = { Text("Message Options", color = AetrixColors.TextPrimary, fontSize = 17.sp) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    DrawerNavRow("Copy", Icons.Filled.ContentCopy) {
                        clipboard.setText(AnnotatedString(target.content))
                        onToast("Copied message.")
                        menuMessage = null
                    }
                    DrawerNavRow("Edit & Resend", Icons.Filled.Edit) {
                        editingMessage = target
                        editBuffer = target.content
                        menuMessage = null
                    }
                    DrawerNavRow("Select Text", Icons.Filled.SelectAll) {
                        selectTextContent = target.content
                        menuMessage = null
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { menuMessage = null }) {
                    Text("Close", color = AetrixColors.TextMuted)
                }
            }
        )
    }

    // Edit Message Dialog
    editingMessage?.let { target ->
        AlertDialog(
            onDismissRequest = { editingMessage = null },
            containerColor = AetrixColors.SurfaceLow,
            title = { Text("Edit Message", color = AetrixColors.TextPrimary) },
            text = {
                OutlinedTextField(
                    value = editBuffer,
                    onValueChange = { editBuffer = it },
                    minLines = 3,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = AetrixColors.Primary,
                        unfocusedBorderColor = AetrixColors.Border,
                        focusedTextColor = AetrixColors.TextPrimary,
                        unfocusedTextColor = AetrixColors.TextPrimary
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    onEditAndResend(target.id, editBuffer)
                    editingMessage = null
                }) {
                    Text("Resend", color = AetrixColors.Primary, fontWeight = FontWeight.SemiBold)
                }
            },
            dismissButton = {
                TextButton(onClick = { editingMessage = null }) {
                    Text("Cancel", color = AetrixColors.TextMuted)
                }
            }
        )
    }

    // Select Text Modal
    selectTextContent?.let { content ->
        AlertDialog(
            onDismissRequest = { selectTextContent = null },
            containerColor = AetrixColors.SurfaceLow,
            title = { Text("Select Text", color = AetrixColors.TextPrimary) },
            text = {
                SelectionContainer {
                    Text(content, color = AetrixColors.TextPrimary, fontSize = 14.sp, lineHeight = 20.sp)
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    clipboard.setText(AnnotatedString(content))
                    onToast("Copied all text.")
                    selectTextContent = null
                }) {
                    Text("Copy All", color = AetrixColors.Primary)
                }
            },
            dismissButton = {
                TextButton(onClick = { selectTextContent = null }) {
                    Text("Close", color = AetrixColors.TextMuted)
                }
            }
        )
    }

    // Rename Conversation Dialog
    renamingConv?.let { target ->
        AlertDialog(
            onDismissRequest = { renamingConv = null },
            containerColor = AetrixColors.SurfaceLow,
            title = { Text("Rename Conversation", color = AetrixColors.TextPrimary) },
            text = {
                OutlinedTextField(
                    value = renameBuffer,
                    onValueChange = { renameBuffer = it },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = AetrixColors.Primary,
                        unfocusedBorderColor = AetrixColors.Border,
                        focusedTextColor = AetrixColors.TextPrimary,
                        unfocusedTextColor = AetrixColors.TextPrimary
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    onRenameConversation(target.id, renameBuffer)
                    renamingConv = null
                }) {
                    Text("Rename", color = AetrixColors.Primary)
                }
            },
            dismissButton = {
                TextButton(onClick = { renamingConv = null }) {
                    Text("Cancel", color = AetrixColors.TextMuted)
                }
            }
        )
    }
}

@Composable
private fun DrawerNavRow(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 11.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Icon(icon, contentDescription = null, tint = AetrixColors.Primary, modifier = Modifier.size(20.dp))
        Text(label, color = AetrixColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Medium)
    }
}
