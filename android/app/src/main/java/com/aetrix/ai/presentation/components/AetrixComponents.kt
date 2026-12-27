package com.aetrix.ai.presentation.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.ChatBubbleOutline
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.GridView
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Send
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aetrix.ai.models.ChatMessage
import com.aetrix.ai.models.MessageRole
import com.aetrix.ai.presentation.theme.AetrixBg
import com.aetrix.ai.presentation.theme.AetrixBlue
import com.aetrix.ai.presentation.theme.AetrixBlueSoft
import com.aetrix.ai.presentation.theme.AetrixBorder
import com.aetrix.ai.presentation.theme.AetrixContainer
import com.aetrix.ai.presentation.theme.AetrixContainerHigh
import com.aetrix.ai.presentation.theme.AetrixDivider
import com.aetrix.ai.presentation.theme.AetrixError
import com.aetrix.ai.presentation.theme.AetrixSurfaceLow
import com.aetrix.ai.presentation.theme.AetrixText
import com.aetrix.ai.presentation.theme.AetrixTextBright
import com.aetrix.ai.presentation.theme.AetrixTextMuted
import com.aetrix.ai.presentation.theme.AetrixTextSubtle

@Composable
fun AetrixLogoBadge(sizeDp: Int = 44) {
    Box(
        modifier = Modifier
            .size(sizeDp.dp)
            .clip(RoundedCornerShape((sizeDp * 0.32f).dp))
            .background(Brush.linearGradient(listOf(AetrixBlue, AetrixBlueSoft))),
        contentAlignment = Alignment.Center
    ) {
        Icon(
            imageVector = Icons.Rounded.AutoAwesome,
            contentDescription = "Aetrix AI Logo",
            tint = Color.White,
            modifier = Modifier.size((sizeDp * 0.56f).dp)
        )
    }
}

@Composable
fun TypingIndicator() {
    val transition = rememberInfiniteTransition(label = "typing")
    Row(
        modifier = Modifier.padding(vertical = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        repeat(3) { idx ->
            val alpha by transition.animateFloat(
                initialValue = 0.25f,
                targetValue = 1f,
                animationSpec = infiniteRepeatable(
                    animation = tween(durationMillis = 600, delayMillis = idx * 140, easing = LinearEasing),
                    repeatMode = RepeatMode.Reverse
                ),
                label = "dot-$idx"
            )
            Box(
                modifier = Modifier
                    .size(8.dp)
                    .alpha(alpha)
                    .clip(CircleShape)
                    .background(AetrixBlue)
            )
        }
    }
}

@Composable
fun AetrixMarkdownText(
    markdown: String,
    modifier: Modifier = Modifier
) {
    val clipboard = LocalClipboardManager.current
    val segments = remember(markdown) { splitCodeBlocks(markdown) }

    SelectionContainer(modifier = modifier) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            segments.forEach { segment ->
                when (segment) {
                    is MarkdownSegment.Code -> {
                        Surface(
                            color = Color(0xFF0D1119),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .border(1.dp, AetrixBorder, RoundedCornerShape(14.dp))
                        ) {
                            Column {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(AetrixContainer)
                                        .padding(horizontal = 12.dp, vertical = 6.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = segment.language.ifBlank { "code" },
                                        color = AetrixTextMuted,
                                        fontSize = 12.sp,
                                        fontFamily = FontFamily.Monospace
                                    )
                                    Row(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(8.dp))
                                            .clickable { clipboard.setText(AnnotatedString(segment.code)) }
                                            .padding(horizontal = 6.dp, vertical = 2.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Icon(
                                            Icons.Rounded.ContentCopy,
                                            contentDescription = "Copy code",
                                            tint = AetrixTextMuted,
                                            modifier = Modifier.size(14.dp)
                                        )
                                        Spacer(Modifier.width(4.dp))
                                        Text("Copy", color = AetrixTextMuted, fontSize = 12.sp)
                                    }
                                }
                                Text(
                                    text = segment.code,
                                    color = Color(0xFFD6E4FF),
                                    fontFamily = FontFamily.Monospace,
                                    fontSize = 13.sp,
                                    lineHeight = 19.sp,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .horizontalScroll(rememberScrollState())
                                        .padding(12.dp)
                                )
                            }
                        }
                    }

                    is MarkdownSegment.Prose -> {
                        segment.text.lines().forEach { rawLine ->
                            val line = rawLine.trimEnd()
                            val trimmed = line.trim()
                            when {
                                trimmed.isEmpty() -> Spacer(Modifier.height(2.dp))
                                trimmed.startsWith("### ") -> Text(
                                    text = trimmed.removePrefix("### "),
                                    color = AetrixTextBright,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 16.sp
                                )
                                trimmed.startsWith("## ") -> Text(
                                    text = trimmed.removePrefix("## "),
                                    color = AetrixTextBright,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 18.sp
                                )
                                trimmed.startsWith("# ") -> Text(
                                    text = trimmed.removePrefix("# "),
                                    color = AetrixTextBright,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 20.sp
                                )
                                trimmed.startsWith("- ") || trimmed.startsWith("* ") -> Row(
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    verticalAlignment = Alignment.Top
                                ) {
                                    Text("•", color = AetrixBlue, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                                    Text(
                                        text = trimmed.drop(2).replace("**", ""),
                                        color = AetrixText,
                                        fontSize = 15.sp,
                                        lineHeight = 23.sp,
                                        modifier = Modifier.weight(1f)
                                    )
                                }
                                else -> Text(
                                    text = line.replace("**", ""),
                                    color = AetrixText,
                                    fontSize = 15.sp,
                                    lineHeight = 23.sp
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

private sealed class MarkdownSegment {
    data class Prose(val text: String) : MarkdownSegment()
    data class Code(val language: String, val code: String) : MarkdownSegment()
}

private fun splitCodeBlocks(input: String): List<MarkdownSegment> {
    val result = mutableListOf<MarkdownSegment>()
    val regex = Regex("```([a-zA-Z0-9_+-]*)\\n([\\s\\S]*?)```")
    var cursor = 0
    for (match in regex.findAll(input)) {
        if (match.range.first > cursor) {
            result.add(MarkdownSegment.Prose(input.substring(cursor, match.range.first)))
        }
        result.add(MarkdownSegment.Code(match.groupValues[1], match.groupValues[2].trimEnd()))
        cursor = match.range.last + 1
    }
    if (cursor < input.length) {
        result.add(MarkdownSegment.Prose(input.substring(cursor)))
    }
    return result
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun MessageBubble(
    message: ChatMessage,
    onEditUserMessage: (ChatMessage) -> Unit,
    onCopyMessage: (String) -> Unit
) {
    if (message.role == MessageRole.USER) {
        var menuExpanded by remember { mutableStateOf(false) }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.End
        ) {
            Box {
                Box(
                    modifier = Modifier
                        .widthIn(max = 290.dp)
                        .clip(RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp, bottomStart = 20.dp, bottomEnd = 6.dp))
                        .background(AetrixBlue)
                        .combinedClickable(
                            onClick = {},
                            onLongClick = { menuExpanded = true }
                        )
                        .padding(horizontal = 16.dp, vertical = 12.dp)
                ) {
                    Text(
                        text = message.content,
                        color = Color.White,
                        fontSize = 15.sp,
                        lineHeight = 22.sp
                    )
                }

                DropdownMenu(
                    expanded = menuExpanded,
                    onDismissRequest = { menuExpanded = false },
                    modifier = Modifier.background(AetrixContainerHigh)
                ) {
                    DropdownMenuItem(
                        text = { Text("Copy", color = AetrixTextBright) },
                        leadingIcon = { Icon(Icons.Rounded.ContentCopy, null, tint = AetrixTextMuted) },
                        onClick = {
                            menuExpanded = false
                            onCopyMessage(message.content)
                        }
                    )
                    DropdownMenuItem(
                        text = { Text("Edit Message", color = AetrixTextBright) },
                        leadingIcon = { Icon(Icons.Rounded.Edit, null, tint = AetrixBlue) },
                        onClick = {
                            menuExpanded = false
                            onEditUserMessage(message)
                        }
                    )
                }
            }
        }
    } else {
        // AI responses allow native text selection directly without a custom long-press menu
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 4.dp)
        ) {
            if (message.isError) {
                Surface(
                    color = AetrixError.copy(alpha = 0.12f),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, AetrixError.copy(alpha = 0.35f), RoundedCornerShape(14.dp))
                ) {
                    Text(
                        text = message.content,
                        color = AetrixError,
                        fontSize = 14.sp,
                        modifier = Modifier.padding(14.dp)
                    )
                }
            } else {
                AetrixMarkdownText(markdown = message.content)
            }
        }
    }
}

@Composable
fun ChatComposer(
    value: String,
    onValueChange: (String) -> Unit,
    isGenerating: Boolean,
    editingLabel: String? = null,
    onCancelEdit: (() -> Unit)? = null,
    onVoiceHint: () -> Unit,
    onSend: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(AetrixBg)
            .padding(horizontal = 12.dp, vertical = 10.dp)
    ) {
        if (editingLabel != null) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 4.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Editing message", color = AetrixBlue, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                if (onCancelEdit != null) {
                    Text(
                        "Cancel",
                        color = AetrixTextMuted,
                        fontSize = 12.sp,
                        modifier = Modifier.clickable { onCancelEdit() }
                    )
                }
            }
        }

        // Clean borderless composer matching current web design (no blue focus border)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(28.dp))
                .background(AetrixContainer)
                .padding(start = 6.dp, end = 6.dp, top = 6.dp, bottom = 6.dp),
            verticalAlignment = Alignment.Bottom
        ) {
            // Plus icon retained visually but intentionally disabled per product requirement
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Rounded.Add,
                    contentDescription = null,
                    tint = AetrixTextMuted,
                    modifier = Modifier.size(22.dp)
                )
            }

            Box(
                modifier = Modifier
                    .weight(1f)
                    .heightIn(min = 40.dp, max = 140.dp)
                    .padding(horizontal = 8.dp, vertical = 10.dp),
                contentAlignment = Alignment.CenterStart
            ) {
                if (value.isEmpty()) {
                    Text("Ask anything", color = AetrixTextSubtle, fontSize = 15.5.sp)
                }
                BasicTextField(
                    value = value,
                    onValueChange = onValueChange,
                    textStyle = TextStyle(
                        color = AetrixTextBright,
                        fontSize = 15.5.sp,
                        lineHeight = 22.sp
                    ),
                    cursorBrush = SolidColor(AetrixBlue),
                    maxLines = 5,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                // Vertical pill divider line left of voice icon
                Box(
                    modifier = Modifier
                        .width(4.dp)
                        .height(24.dp)
                        .clip(RoundedCornerShape(999.dp))
                        .background(AetrixDivider)
                )

                if (value.trim().isEmpty()) {
                    IconButton(onClick = onVoiceHint, modifier = Modifier.size(40.dp)) {
                        Icon(
                            imageVector = Icons.Rounded.Mic,
                            contentDescription = "Voice input",
                            tint = AetrixText
                        )
                    }
                } else {
                    Box(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .background(if (isGenerating) AetrixContainerHigh else AetrixBlue)
                            .clickable(enabled = !isGenerating, onClick = onSend),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Send,
                            contentDescription = "Send message",
                            tint = Color.White,
                            modifier = Modifier.size(19.dp)
                        )
                    }
                }
            }
        }
    }
}

data class NavTabItem(val route: String, val label: String, val icon: ImageVector)

val AetrixBottomTabs = listOf(
    NavTabItem("chat", "Chat", Icons.Rounded.ChatBubbleOutline),
    NavTabItem("features", "Tools", Icons.Rounded.GridView),
    NavTabItem("history", "History", Icons.Rounded.History),
    NavTabItem("account", "Account", Icons.Rounded.Person)
)

@Composable
fun AetrixBottomBar(
    currentRoute: String,
    onNavigate: (String) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(AetrixSurfaceLow)
            .border(width = 1.dp, color = AetrixBorder.copy(alpha = 0.6f))
            .padding(vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceAround,
        verticalAlignment = Alignment.CenterVertically
    ) {
        AetrixBottomTabs.forEach { tab ->
            val selected = currentRoute == tab.route
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier
                    .clip(RoundedCornerShape(12.dp))
                    .clickable { onNavigate(tab.route) }
                    .padding(horizontal = 16.dp, vertical = 4.dp)
            ) {
                Icon(
                    imageVector = tab.icon,
                    contentDescription = tab.label,
                    tint = if (selected) AetrixBlue else AetrixTextSubtle,
                    modifier = Modifier.size(22.dp)
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    text = tab.label,
                    color = if (selected) AetrixBlue else AetrixTextSubtle,
                    fontSize = 11.sp,
                    fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal
                )
            }
        }
    }
}
