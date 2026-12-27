package com.aetrix.ai.ui.components

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.Cloud
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.outlined.Book
import androidx.compose.material.icons.outlined.Cloud
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aetrix.ai.R
import com.aetrix.ai.data.model.CloudTint
import com.aetrix.ai.ui.theme.AetrixColors

enum class PrimaryTab(val label: String) {
    HOME("Home"),
    CLOUD("Cloud"),
    LIBRARY("Library")
}

@Composable
fun AetrixCloudAvatar(
    size: Dp = 86.dp,
    floating: Boolean = true,
    tint: CloudTint = CloudTint.BLUE,
    modifier: Modifier = Modifier
) {
    val yOffset = if (floating) {
        val transition = rememberInfiniteTransition(label = "aetrix_float")
        val animated by transition.animateFloat(
            initialValue = 0f,
            targetValue = -6f,
            animationSpec = infiniteRepeatable(
                animation = tween(durationMillis = 2800, easing = FastOutSlowInEasing),
                repeatMode = RepeatMode.Reverse
            ),
            label = "float_y"
        )
        animated.dp
    } else 0.dp

    Box(
        modifier = modifier
            .size(size)
            .offset(y = yOffset),
        contentAlignment = Alignment.Center
    ) {
        Image(
            painter = painterResource(id = R.drawable.aetrix_logo),
            contentDescription = "Aetrix AI logo",
            contentScale = ContentScale.Fit,
            modifier = Modifier.size(size),
            colorFilter = if (tint != CloudTint.BLUE) {
                ColorFilter.tint(Color(tint.hex).copy(alpha = 0.22f), androidx.compose.ui.graphics.BlendMode.SrcAtop)
            } else null
        )
    }
}

@Composable
fun AetrixWordmark(
    fontSize: Int = 24,
    showTagline: Boolean = false
) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            text = buildAnnotatedString {
                withStyle(SpanStyle(color = AetrixColors.TextPrimary, fontWeight = FontWeight.Normal)) {
                    append("Aetrix ")
                }
                withStyle(SpanStyle(color = AetrixColors.Primary, fontWeight = FontWeight.SemiBold)) {
                    append("AI")
                }
            },
            fontSize = fontSize.sp
        )
        if (showTagline) {
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Your proactive AI assistant",
                fontSize = 12.sp,
                color = AetrixColors.TextMuted
            )
        }
    }
}

@Composable
fun AetrixBottomNav(
    activeTab: PrimaryTab,
    onSelectTab: (PrimaryTab) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(AetrixColors.Background.copy(alpha = 0.96f))
    ) {
        HorizontalDivider(color = AetrixColors.Border.copy(alpha = 0.7f), thickness = 1.dp)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically
        ) {
            BottomNavItem(
                label = "Home",
                selected = activeTab == PrimaryTab.HOME,
                selectedIcon = Icons.Filled.Home,
                unselectedIcon = Icons.Outlined.Home,
                onClick = { onSelectTab(PrimaryTab.HOME) }
            )
            BottomNavItem(
                label = "Cloud",
                selected = activeTab == PrimaryTab.CLOUD,
                selectedIcon = Icons.Filled.Cloud,
                unselectedIcon = Icons.Outlined.Cloud,
                onClick = { onSelectTab(PrimaryTab.CLOUD) }
            )
            BottomNavItem(
                label = "Library",
                selected = activeTab == PrimaryTab.LIBRARY,
                selectedIcon = Icons.Filled.Book,
                unselectedIcon = Icons.Outlined.Book,
                onClick = { onSelectTab(PrimaryTab.LIBRARY) }
            )
        }
    }
}

@Composable
private fun BottomNavItem(
    label: String,
    selected: Boolean,
    selectedIcon: ImageVector,
    unselectedIcon: ImageVector,
    onClick: () -> Unit
) {
    val bg = if (selected) AetrixColors.Surface else Color.Transparent
    val tint = if (selected) AetrixColors.Primary else AetrixColors.TextMuted

    Column(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(bg)
            .clickable(onClick = onClick)
            .padding(horizontal = 18.dp, vertical = 7.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(2.dp)
    ) {
        Icon(
            imageVector = if (selected) selectedIcon else unselectedIcon,
            contentDescription = label,
            tint = tint,
            modifier = Modifier.size(21.dp)
        )
        Text(
            text = label,
            color = tint,
            fontSize = 10.sp,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium
        )
    }
}

/**
 * Primary chat composer matching the Aetrix AI web app:
 * - Left Plus (+) icon is intentionally visible and completely NON-FUNCTIONAL.
 * - Multiline input grows vertically.
 * - Thin vertical pill divider (#4A4F5A) sits before the microphone button.
 */
@Composable
fun AetrixChatComposer(
    text: String,
    onTextChange: (String) -> Unit,
    placeholder: String,
    isBusy: Boolean,
    onSend: () -> Unit,
    onVoiceClick: () -> Unit,
    modifier: Modifier = Modifier,
    showDisabledPlus: Boolean = true
) {
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(28.dp),
        color = AetrixColors.Surface,
        border = BorderStroke(1.dp, AetrixColors.Border)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (showDisabledPlus) {
                // Intentionally disabled Plus (+) icon: zero click/tap/touch handlers
                Box(
                    modifier = Modifier
                        .size(38.dp)
                        .clip(CircleShape)
                        .alpha(0.72f),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Filled.Add,
                        contentDescription = null,
                        tint = AetrixColors.TextMuted,
                        modifier = Modifier.size(20.dp)
                    )
                }
            } else {
                Spacer(modifier = Modifier.width(8.dp))
            }

            Box(
                modifier = Modifier
                    .weight(1f)
                    .heightIn(min = 38.dp, max = 140.dp)
                    .padding(horizontal = 6.dp, vertical = 6.dp),
                contentAlignment = Alignment.CenterStart
            ) {
                if (text.isEmpty()) {
                    Text(
                        text = placeholder,
                        color = AetrixColors.TextSubtle,
                        fontSize = 14.5.sp,
                        maxLines = 1
                    )
                }
                BasicTextField(
                    value = text,
                    onValueChange = onTextChange,
                    textStyle = TextStyle(
                        color = AetrixColors.TextPrimary,
                        fontSize = 14.5.sp,
                        lineHeight = 20.sp
                    ),
                    cursorBrush = SolidColor(AetrixColors.Primary),
                    maxLines = 5,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            // Thin vertical pill divider before microphone icon
            Box(
                modifier = Modifier
                    .padding(horizontal = 4.dp)
                    .width(1.dp)
                    .height(22.dp)
                    .clip(RoundedCornerShape(1.dp))
                    .background(AetrixColors.VoiceDivider)
            )

            // Native microphone voice input trigger
            Box(
                modifier = Modifier
                    .size(36.dp)
                    .clip(CircleShape)
                    .clickable(onClick = onVoiceClick),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Filled.Mic,
                    contentDescription = "Voice input",
                    tint = AetrixColors.TextMuted,
                    modifier = Modifier.size(20.dp)
                )
            }

            Spacer(modifier = Modifier.width(4.dp))

            val canSend = text.isNotBlank() && !isBusy
            Box(
                modifier = Modifier
                    .size(36.dp)
                    .clip(CircleShape)
                    .background(if (canSend) AetrixColors.Primary else AetrixColors.SurfaceHigh)
                    .clickable(enabled = canSend, onClick = onSend),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Filled.ArrowUpward,
                    contentDescription = "Send message",
                    tint = if (canSend) Color.White else AetrixColors.TextSubtle,
                    modifier = Modifier.size(18.dp)
                )
            }
        }
    }
}

@Composable
fun TypingIndicatorDots() {
    val transition = rememberInfiniteTransition(label = "typing")
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(AetrixColors.Surface)
            .border(1.dp, AetrixColors.Border, RoundedCornerShape(50))
            .padding(horizontal = 14.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.spacedBy(5.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        repeat(3) { index ->
            val alpha by transition.animateFloat(
                initialValue = 0.35f,
                targetValue = 1f,
                animationSpec = infiniteRepeatable(
                    animation = tween(550, delayMillis = index * 140),
                    repeatMode = RepeatMode.Reverse
                ),
                label = "dot_$index"
            )
            Box(
                modifier = Modifier
                    .size(7.dp)
                    .alpha(alpha)
                    .clip(CircleShape)
                    .background(AetrixColors.Primary)
            )
        }
    }
}
