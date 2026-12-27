package com.aetrix.ai.presentation.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable

private val AetrixDarkScheme = darkColorScheme(
    primary = AetrixBlue,
    onPrimary = AetrixTextBright,
    secondary = AetrixBlueSoft,
    onSecondary = AetrixTextBright,
    background = AetrixBg,
    onBackground = AetrixText,
    surface = AetrixSurfaceLow,
    onSurface = AetrixText,
    surfaceVariant = AetrixContainer,
    onSurfaceVariant = AetrixTextMuted,
    outline = AetrixBorder,
    error = AetrixError,
    onError = AetrixTextBright
)

@Composable
fun AetrixAITheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = AetrixDarkScheme,
        typography = AetrixTypography,
        content = content
    )
}
