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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.PictureAsPdf
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.Summarize
import androidx.compose.material.icons.rounded.Terminal
import androidx.compose.material.icons.rounded.Translate
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aetrix.ai.models.ToolType
import com.aetrix.ai.presentation.theme.AetrixBg
import com.aetrix.ai.presentation.theme.AetrixBlue
import com.aetrix.ai.presentation.theme.AetrixBorder
import com.aetrix.ai.presentation.theme.AetrixContainer
import com.aetrix.ai.presentation.theme.AetrixCyan
import com.aetrix.ai.presentation.theme.AetrixTextBright
import com.aetrix.ai.presentation.theme.AetrixTextMuted
import com.aetrix.ai.presentation.theme.AetrixTextSubtle

@Composable
fun FeaturesScreen(onOpenTool: (ToolType) -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(AetrixBg)
    ) {
        Column(modifier = Modifier.padding(horizontal = 20.dp, vertical = 18.dp)) {
            Text("AI Tools", color = AetrixTextBright, fontSize = 26.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(4.dp))
            Text("Specialized workspaces powered by Aetrix AI", color = AetrixTextMuted, fontSize = 14.sp)
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            items(ToolType.entries) { tool ->
                val (icon, tint) = toolVisual(tool)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(AetrixContainer)
                        .border(1.dp, AetrixBorder, RoundedCornerShape(18.dp))
                        .clickable { onOpenTool(tool) }
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(46.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(tint.copy(alpha = 0.14f)),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(icon, contentDescription = tool.title, tint = tint, modifier = Modifier.size(24.dp))
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(tool.title, color = AetrixTextBright, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                        Spacer(Modifier.height(2.dp))
                        Text(tool.description, color = AetrixTextMuted, fontSize = 13.sp)
                    }
                    Icon(Icons.Rounded.ChevronRight, contentDescription = null, tint = AetrixTextSubtle)
                }
            }
        }
    }
}

private fun toolVisual(tool: ToolType): Pair<ImageVector, Color> = when (tool) {
    ToolType.TRANSLATE -> Icons.Rounded.Translate to AetrixBlue
    ToolType.SUMMARIZER -> Icons.Rounded.Summarize to Color(0xFF34D399)
    ToolType.CODY -> Icons.Rounded.Code to Color(0xFF818CF8)
    ToolType.RESUME -> Icons.Rounded.Description to Color(0xFFFB923C)
    ToolType.PDF -> Icons.Rounded.PictureAsPdf to Color(0xFFF87171)
    ToolType.CODE_GEN -> Icons.Rounded.Terminal to Color(0xFF10B981)
    ToolType.STUDY -> Icons.Rounded.School to AetrixCyan
}
