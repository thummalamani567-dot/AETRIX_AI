package com.aetrix.ai.ui.components

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Link
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.PlayCircleOutline
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aetrix.ai.data.model.RichContentPayload
import com.aetrix.ai.ui.theme.AetrixColors

private sealed interface MdBlock {
    data class Paragraph(val text: String) : MdBlock
    data class Heading(val level: Int, val text: String) : MdBlock
    data class Bullet(val text: String) : MdBlock
    data class CodeBlock(val language: String, val code: String) : MdBlock
    data class Quote(val text: String) : MdBlock
}

private fun parseMarkdownBlocks(raw: String): List<MdBlock> {
    val lines = raw.replace("\r\n", "\n").split("\n")
    val blocks = mutableListOf<MdBlock>()
    var i = 0
    while (i < lines.size) {
        val line = lines[i]
        val trimmed = line.trim()
        if (trimmed.isEmpty()) {
            i++
            continue
        }
        if (trimmed.startsWith("```")) {
            val lang = trimmed.removePrefix("```").trim()
            val codeBuf = StringBuilder()
            i++
            while (i < lines.size && !lines[i].trim().startsWith("```")) {
                if (codeBuf.isNotEmpty()) codeBuf.append('\n')
                codeBuf.append(lines[i])
                i++
            }
            if (i < lines.size) i++
            blocks.add(MdBlock.CodeBlock(lang, codeBuf.toString()))
            continue
        }
        if (trimmed.startsWith("### ")) {
            blocks.add(MdBlock.Heading(3, trimmed.removePrefix("### ")))
            i++
            continue
        }
        if (trimmed.startsWith("## ")) {
            blocks.add(MdBlock.Heading(2, trimmed.removePrefix("## ")))
            i++
            continue
        }
        if (trimmed.startsWith("# ")) {
            blocks.add(MdBlock.Heading(1, trimmed.removePrefix("# ")))
            i++
            continue
        }
        if (trimmed.startsWith("> ")) {
            blocks.add(MdBlock.Quote(trimmed.removePrefix("> ")))
            i++
            continue
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
            blocks.add(MdBlock.Bullet(trimmed.substring(2)))
            i++
            continue
        }
        if (Regex("^\\d+\\.\\s+.*").matches(trimmed)) {
            blocks.add(MdBlock.Bullet(trimmed))
            i++
            continue
        }
        val para = StringBuilder(line)
        i++
        while (i < lines.size) {
            val next = lines[i].trim()
            if (next.isEmpty() || next.startsWith("```") || next.startsWith("#") ||
                next.startsWith("- ") || next.startsWith("* ") || next.startsWith("> ")
            ) break
            para.append('\n').append(lines[i])
            i++
        }
        blocks.add(MdBlock.Paragraph(para.toString()))
    }
    return blocks
}

private fun parseInlineStyles(text: String): AnnotatedString = buildAnnotatedString {
    var i = 0
    while (i < text.length) {
        when {
            text.startsWith("**", i) -> {
                val end = text.indexOf("**", i + 2)
                if (end > i + 2) {
                    withStyle(SpanStyle(fontWeight = FontWeight.Bold, color = AetrixColors.TextPrimary)) {
                        append(text.substring(i + 2, end))
                    }
                    i = end + 2
                } else {
                    append('*')
                    i++
                }
            }
            text[i] == '`' -> {
                val end = text.indexOf('`', i + 1)
                if (end > i + 1) {
                    withStyle(
                        SpanStyle(
                            fontFamily = FontFamily.Monospace,
                            fontSize = 13.sp,
                            background = AetrixColors.SurfaceHigh,
                            color = AetrixColors.PrimarySoft
                        )
                    ) {
                        append(text.substring(i + 1, end))
                    }
                    i = end + 1
                } else {
                    append('`')
                    i++
                }
            }
            text[i] == '*' && i + 1 < text.length && text[i + 1] != ' ' -> {
                val end = text.indexOf('*', i + 1)
                if (end > i + 1) {
                    withStyle(SpanStyle(fontStyle = FontStyle.Italic)) {
                        append(text.substring(i + 1, end))
                    }
                    i = end + 1
                } else {
                    append('*')
                    i++
                }
            }
            else -> {
                append(text[i])
                i++
            }
        }
    }
}

@Composable
fun MarkdownTextBlock(
    markdown: String,
    modifier: Modifier = Modifier
) {
    val blocks = remember(markdown) { parseMarkdownBlocks(markdown) }
    val clipboard = LocalClipboardManager.current

    SelectionContainer {
        Column(
            modifier = modifier,
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            blocks.forEach { block ->
                when (block) {
                    is MdBlock.Heading -> Text(
                        text = parseInlineStyles(block.text),
                        color = AetrixColors.TextPrimary,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = when (block.level) {
                            1 -> 19.sp
                            2 -> 17.sp
                            else -> 15.5.sp
                        },
                        lineHeight = 24.sp
                    )
                    is MdBlock.Paragraph -> Text(
                        text = parseInlineStyles(block.text),
                        color = AetrixColors.TextPrimary,
                        fontSize = 14.5.sp,
                        lineHeight = 22.sp
                    )
                    is MdBlock.Bullet -> Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.padding(start = 4.dp)
                    ) {
                        val isNumbered = Regex("^\\d+\\.").containsMatchIn(block.text)
                        if (!isNumbered) {
                            Text("•", color = AetrixColors.Primary, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                        }
                        Text(
                            text = parseInlineStyles(block.text),
                            color = AetrixColors.TextPrimary,
                            fontSize = 14.5.sp,
                            lineHeight = 21.sp,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    is MdBlock.Quote -> Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(6.dp))
                            .background(AetrixColors.SurfaceLow)
                            .padding(10.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .width(3.dp)
                                .height(20.dp)
                                .background(AetrixColors.Primary)
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Text(
                            text = parseInlineStyles(block.text),
                            color = AetrixColors.TextMuted,
                            fontStyle = FontStyle.Italic,
                            fontSize = 14.sp
                        )
                    }
                    is MdBlock.CodeBlock -> {
                        var copied by remember { mutableStateOf(false) }
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = AetrixColors.CodeBg,
                            border = BorderStroke(1.dp, AetrixColors.Border),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(AetrixColors.SurfaceLow)
                                        .padding(horizontal = 12.dp, vertical = 7.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = block.language.ifBlank { "code" }.uppercase(),
                                        color = AetrixColors.TextMuted,
                                        fontSize = 11.sp,
                                        fontFamily = FontFamily.Monospace
                                    )
                                    Row(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(8.dp))
                                            .clickable {
                                                clipboard.setText(AnnotatedString(block.code))
                                                copied = true
                                            }
                                            .padding(horizontal = 6.dp, vertical = 2.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Icon(
                                            imageVector = if (copied) Icons.Filled.Check else Icons.Filled.ContentCopy,
                                            contentDescription = "Copy code",
                                            tint = if (copied) AetrixColors.Success else AetrixColors.TextMuted,
                                            modifier = Modifier.size(13.dp)
                                        )
                                        Text(
                                            text = if (copied) "Copied" else "Copy",
                                            color = if (copied) AetrixColors.Success else AetrixColors.TextMuted,
                                            fontSize = 11.sp
                                        )
                                    }
                                }
                                Text(
                                    text = block.code,
                                    color = AetrixColors.TextPrimary,
                                    fontFamily = FontFamily.Monospace,
                                    fontSize = 12.5.sp,
                                    lineHeight = 19.sp,
                                    modifier = Modifier
                                        .horizontalScroll(rememberScrollState())
                                        .padding(12.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun RichContentSection(payload: RichContentPayload) {
    val context = LocalContext.current
    val openUrl: (String) -> Unit = { url ->
        runCatching {
            val uri = Uri.parse(url)
            if (uri.scheme == "https" || uri.scheme == "http") {
                context.startActivity(Intent(Intent.ACTION_VIEW, uri))
            }
        }
    }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        if (!payload.locations.isNullOrEmpty()) {
            payload.locations.forEach { loc ->
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = AetrixColors.Surface,
                    border = BorderStroke(1.dp, AetrixColors.Border),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { openUrl(loc.googleMapsUrl.ifBlank { loc.osmUrl }) }
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Icon(Icons.Filled.LocationOn, contentDescription = null, tint = AetrixColors.Primary)
                        Column(modifier = Modifier.weight(1f)) {
                            Text(loc.name, color = AetrixColors.TextPrimary, fontWeight = FontWeight.SemiBold, fontSize = 13.5.sp)
                            Text("Open in Maps", color = AetrixColors.PrimarySoft, fontSize = 11.5.sp)
                        }
                    }
                }
            }
        }

        if (!payload.videos.isNullOrEmpty()) {
            payload.videos.forEach { video ->
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = AetrixColors.Surface,
                    border = BorderStroke(1.dp, AetrixColors.Border),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { openUrl(video.watchUrl) }
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Icon(Icons.Filled.PlayCircleOutline, contentDescription = null, tint = AetrixColors.Primary)
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                video.title,
                                color = AetrixColors.TextPrimary,
                                fontWeight = FontWeight.Medium,
                                fontSize = 13.sp,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(video.channel, color = AetrixColors.TextMuted, fontSize = 11.5.sp)
                        }
                    }
                }
            }
        }

        if (!payload.sources.isNullOrEmpty()) {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Sources", color = AetrixColors.TextMuted, fontSize = 11.5.sp, fontWeight = FontWeight.SemiBold)
                payload.sources.forEach { src ->
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = AetrixColors.SurfaceLow,
                        border = BorderStroke(1.dp, AetrixColors.Border),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { openUrl(src.url) }
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(Icons.Filled.Link, contentDescription = null, tint = AetrixColors.Primary, modifier = Modifier.size(15.dp))
                            Text(
                                text = src.title.ifBlank { src.url },
                                color = AetrixColors.PrimarySoft,
                                fontSize = 12.5.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
        }
    }
}
