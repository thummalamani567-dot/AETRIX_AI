package com.aetrix.ai.ui.screens

import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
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
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Code
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.EditNote
import androidx.compose.material.icons.filled.Forum
import androidx.compose.material.icons.filled.PictureAsPdf
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Summarize
import androidx.compose.material.icons.filled.Terminal
import androidx.compose.material.icons.filled.Translate
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aetrix.ai.data.model.MessageRole
import com.aetrix.ai.data.model.ToolHistorySession
import com.aetrix.ai.domain.AetrixCatalog
import com.aetrix.ai.ui.components.AetrixChatComposer
import com.aetrix.ai.ui.components.AetrixCloudAvatar
import com.aetrix.ai.ui.components.MarkdownTextBlock
import com.aetrix.ai.ui.components.TypingIndicatorDots
import com.aetrix.ai.ui.state.ToolsUiState
import com.aetrix.ai.ui.theme.AetrixColors

private fun toolIcon(toolId: String): ImageVector = when (toolId) {
    "chat" -> Icons.Filled.Forum
    "translate" -> Icons.Filled.Translate
    "summarizer" -> Icons.Filled.Summarize
    "cody" -> Icons.Filled.Code
    "resume" -> Icons.Filled.Description
    "pdf" -> Icons.Filled.PictureAsPdf
    "code-gen" -> Icons.Filled.Terminal
    "study" -> Icons.Filled.School
    else -> Icons.Filled.Forum
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun FeaturesHubScreen(
    userName: String,
    history: List<ToolHistorySession>,
    onBack: () -> Unit,
    onOpenTool: (toolId: String, sessionId: String?) -> Unit,
    onRenameSession: (String, String) -> Unit,
    onDeleteSession: (String) -> Unit
) {
    var search by remember { mutableStateOf("") }
    var menuSession by remember { mutableStateOf<ToolHistorySession?>(null) }
    var renamingSession by remember { mutableStateOf<ToolHistorySession?>(null) }
    var renameBuffer by remember { mutableStateOf("") }

    val filteredTools = AetrixCatalog.ALL_TOOLS.filter {
        search.isBlank() ||
            it.name.contains(search, ignoreCase = true) ||
            it.desc.contains(search, ignoreCase = true)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(AetrixColors.Background)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(64.dp)
                .padding(horizontal = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                AetrixCloudAvatar(size = 30.dp, floating = false)
                Text("Aetrix AI", color = AetrixColors.TextPrimary, fontWeight = FontWeight.SemiBold, fontSize = 16.sp)
            }
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = AetrixColors.TextPrimary)
            }
        }

        LazyVerticalGrid(
            columns = GridCells.Fixed(2),
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item(span = { GridItemSpan(2) }) {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        "Hello, ${userName.ifBlank { "Aetrix User" }}",
                        color = AetrixColors.TextPrimary,
                        fontSize = 26.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text("Pick a tool to get started.", color = AetrixColors.TextMuted, fontSize = 13.5.sp)
                    OutlinedTextField(
                        value = search,
                        onValueChange = { search = it },
                        placeholder = { Text("Search tools...", color = AetrixColors.TextSubtle, fontSize = 14.sp) },
                        leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null, tint = AetrixColors.TextSubtle) },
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
                    Text(
                        "TOOLS",
                        color = AetrixColors.TextMuted,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 1.4.sp,
                        modifier = Modifier.padding(top = 6.dp)
                    )
                }
            }

            items(filteredTools, key = { it.id }) { tool ->
                Surface(
                    shape = RoundedCornerShape(22.dp),
                    color = AetrixColors.Surface,
                    border = BorderStroke(1.dp, AetrixColors.Border),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onOpenTool(tool.id, null) }
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(50.dp)
                                .background(AetrixColors.PrimaryContainer, RoundedCornerShape(16.dp)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(toolIcon(tool.id), contentDescription = null, tint = Color(0xFFAAC7FF), modifier = Modifier.size(26.dp))
                        }
                        Text(
                            tool.name,
                            color = AetrixColors.TextPrimary,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            textAlign = TextAlign.Center,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            tool.desc,
                            color = AetrixColors.TextMuted,
                            fontSize = 11.5.sp,
                            textAlign = TextAlign.Center,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                            lineHeight = 15.sp
                        )
                        Button(
                            onClick = { onOpenTool(tool.id, null) },
                            shape = RoundedCornerShape(50),
                            colors = ButtonDefaults.buttonColors(containerColor = AetrixColors.Primary),
                            modifier = Modifier.fillMaxWidth().height(34.dp),
                            contentPadding = PaddingValues(0.dp)
                        ) {
                            Text("Open", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }

            if (search.isBlank()) {
                item(span = { GridItemSpan(2) }) {
                    Column(modifier = Modifier.padding(top = 12.dp, bottom = 16.dp)) {
                        Text(
                            "RECENT CHATS",
                            color = AetrixColors.TextMuted,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 1.4.sp,
                            modifier = Modifier.padding(bottom = 8.dp)
                        )
                        Surface(
                            shape = RoundedCornerShape(20.dp),
                            color = AetrixColors.Surface,
                            border = BorderStroke(1.dp, AetrixColors.Border),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            if (history.isEmpty()) {
                                Column(
                                    modifier = Modifier.padding(24.dp).fillMaxWidth(),
                                    horizontalAlignment = Alignment.CenterHorizontally
                                ) {
                                    Text("No recent chats", color = AetrixColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                                    Text("Start a tool session to see it here.", color = AetrixColors.TextMuted, fontSize = 11.5.sp)
                                }
                            } else {
                                Column {
                                    history.forEachIndexed { idx, session ->
                                        if (idx > 0) HorizontalDivider(color = AetrixColors.Border)
                                        Row(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .combinedClickable(
                                                    onClick = { onOpenTool(session.toolId, session.id) },
                                                    onLongClick = { menuSession = session }
                                                )
                                                .padding(horizontal = 16.dp, vertical = 13.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Icon(toolIcon(session.toolId), contentDescription = null, tint = AetrixColors.Primary, modifier = Modifier.size(18.dp))
                                            Spacer(modifier = Modifier.width(12.dp))
                                            Text(
                                                session.title,
                                                color = AetrixColors.TextPrimary,
                                                fontSize = 13.sp,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis,
                                                modifier = Modifier.weight(1f)
                                            )
                                            Text(
                                                AetrixCatalog.formatHistoryTimestamp(session.updatedAt),
                                                color = AetrixColors.TextSubtle,
                                                fontSize = 11.sp
                                            )
                                            Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = AetrixColors.TextSubtle, modifier = Modifier.size(18.dp))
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

    menuSession?.let { target ->
        AlertDialog(
            onDismissRequest = { menuSession = null },
            containerColor = AetrixColors.SurfaceLow,
            title = { Text(target.title, color = AetrixColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    TextButton(onClick = {
                        renamingSession = target
                        renameBuffer = target.title
                        menuSession = null
                    }) { Text("Rename Chat", color = AetrixColors.TextPrimary) }
                    TextButton(onClick = {
                        onDeleteSession(target.id)
                        menuSession = null
                    }) { Text("Delete Chat", color = AetrixColors.Error) }
                }
            },
            confirmButton = {
                TextButton(onClick = { menuSession = null }) { Text("Close", color = AetrixColors.TextMuted) }
            }
        )
    }

    renamingSession?.let { target ->
        AlertDialog(
            onDismissRequest = { renamingSession = null },
            containerColor = AetrixColors.SurfaceLow,
            title = { Text("Rename Session", color = AetrixColors.TextPrimary) },
            text = {
                OutlinedTextField(value = renameBuffer, onValueChange = { renameBuffer = it }, singleLine = true, modifier = Modifier.fillMaxWidth())
            },
            confirmButton = {
                TextButton(onClick = {
                    onRenameSession(target.id, renameBuffer)
                    renamingSession = null
                }) { Text("Save", color = AetrixColors.Primary) }
            },
            dismissButton = {
                TextButton(onClick = { renamingSession = null }) { Text("Cancel", color = AetrixColors.TextMuted) }
            }
        )
    }
}

@Composable
fun ToolWorkspaceScreen(
    toolId: String,
    toolsState: ToolsUiState,
    onBack: () -> Unit,
    onNewSession: () -> Unit,
    onSendPrompt: (String) -> Unit,
    onSummarizePdf: (name: String, size: String, extractedText: String) -> Unit
) {
    val tool = AetrixCatalog.toolById(toolId)
    val context = LocalContext.current
    var draft by remember { mutableStateOf("") }

    val pdfLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri != null) {
            var name = "Document.pdf"
            var sizeLabel = "Unknown size"
            context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
                val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
                if (cursor.moveToFirst()) {
                    if (nameIdx >= 0) name = cursor.getString(nameIdx) ?: name
                    if (sizeIdx >= 0) {
                        val bytes = cursor.getLong(sizeIdx)
                        sizeLabel = if (bytes >= 1024 * 1024) {
                            String.format("%.2f MB", bytes / (1024.0 * 1024.0))
                        } else {
                            "${(bytes / 1024).coerceAtLeast(1)} KB"
                        }
                    }
                }
            }
            val snippet = runCatching {
                context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { reader ->
                    reader.readText().take(3000)
                }.orEmpty()
            }.getOrDefault("")
            onSummarizePdf(name, sizeLabel, snippet.ifBlank { "Document uploaded via native Android picker." })
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(AetrixColors.Background)
            .imePadding()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(60.dp)
                .padding(horizontal = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = AetrixColors.TextPrimary)
            }
            Text(tool.name, color = AetrixColors.TextPrimary, fontWeight = FontWeight.SemiBold, fontSize = 16.sp)
            IconButton(onClick = onNewSession) {
                Icon(Icons.Filled.EditNote, contentDescription = "New session", tint = AetrixColors.TextPrimary)
            }
        }

        if (toolId == "pdf") {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = AetrixColors.Surface,
                border = BorderStroke(1.dp, AetrixColors.Border),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 6.dp)
                    .clickable { pdfLauncher.launch(arrayOf("application/pdf", "text/plain")) }
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Icon(Icons.Filled.UploadFile, contentDescription = null, tint = AetrixColors.Primary)
                    Column {
                        Text("Pick PDF or Text File", color = AetrixColors.TextPrimary, fontWeight = FontWeight.SemiBold, fontSize = 13.5.sp)
                        Text("Upload a document for an instant summary", color = AetrixColors.TextMuted, fontSize = 11.5.sp)
                    }
                }
            }
        }

        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            if (toolsState.activeMessages.isEmpty()) {
                item {
                    Column(
                        modifier = Modifier.fillMaxWidth().padding(vertical = 48.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(64.dp)
                                .background(AetrixColors.PrimaryContainer, RoundedCornerShape(20.dp)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(toolIcon(toolId), contentDescription = null, tint = Color(0xFFAAC7FF), modifier = Modifier.size(32.dp))
                        }
                        Text(tool.name, color = AetrixColors.TextPrimary, fontSize = 20.sp, fontWeight = FontWeight.SemiBold)
                        Text(tool.desc, color = AetrixColors.TextMuted, fontSize = 13.5.sp, textAlign = TextAlign.Center)
                    }
                }
            } else {
                items(toolsState.activeMessages, key = { it.id }) { msg ->
                    if (msg.role == MessageRole.USER) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                            Surface(
                                shape = RoundedCornerShape(20.dp, 20.dp, 6.dp, 20.dp),
                                color = AetrixColors.Primary,
                                modifier = Modifier.widthIn(max = 290.dp)
                            ) {
                                Text(msg.content, color = Color.White, fontSize = 14.sp, modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp))
                            }
                        }
                    } else {
                        Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
                            AetrixCloudAvatar(size = 26.dp, floating = false)
                            Spacer(modifier = Modifier.width(8.dp))
                            if (msg.content.isBlank() && toolsState.isSending) {
                                TypingIndicatorDots()
                            } else {
                                MarkdownTextBlock(markdown = msg.content, modifier = Modifier.weight(1f))
                            }
                        }
                    }
                }
            }
        }

        Box(modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp)) {
            AetrixChatComposer(
                text = draft,
                onTextChange = { draft = it },
                placeholder = tool.placeholder,
                isBusy = toolsState.isSending,
                onSend = {
                    val toSend = draft
                    draft = ""
                    onSendPrompt(toSend)
                },
                onVoiceClick = {},
                showDisabledPlus = true
            )
        }
    }
}
