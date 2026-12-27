package com.aetrix.ai.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

object AetrixColors {
    val Background = Color(0xFF10131B)
    val SurfaceLow = Color(0xFF181C23)
    val Surface = Color(0xFF1C2027)
    val SurfaceHigh = Color(0xFF262A32)
    val Border = Color(0xFF31353D)
    val VoiceDivider = Color(0xFF4A4F5A)
    val Primary = Color(0xFF0A84FF)
    val PrimaryHover = Color(0xFF0073E0)
    val PrimarySoft = Color(0xFF3E90FF)
    val PrimaryContainer = Color(0xFF1E3557)
    val TextPrimary = Color(0xFFE0E2ED)
    val TextMuted = Color(0xFFC0C6D6)
    val TextSubtle = Color(0xFF8B91A0)
    val Error = Color(0xFFF43F5E)
    val ErrorSurface = Color(0xFF2A141B)
    val Success = Color(0xFF10B981)
    val Warning = Color(0xFFF59E0B)
    val CodeBg = Color(0xFF0D1017)
}

private val AetrixDarkColorScheme = darkColorScheme(
    primary = AetrixColors.Primary,
    onPrimary = Color.White,
    primaryContainer = AetrixColors.PrimaryContainer,
    onPrimaryContainer = Color(0xFFAAC7FF),
    secondary = AetrixColors.PrimarySoft,
    onSecondary = Color.White,
    background = AetrixColors.Background,
    onBackground = AetrixColors.TextPrimary,
    surface = AetrixColors.Surface,
    onSurface = AetrixColors.TextPrimary,
    surfaceVariant = AetrixColors.SurfaceHigh,
    onSurfaceVariant = AetrixColors.TextMuted,
    outline = AetrixColors.Border,
    error = AetrixColors.Error,
    onError = Color.White
)

private val AetrixTypography = Typography(
    displaySmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 28.sp,
        lineHeight = 34.sp,
        letterSpacing = (-0.5).sp
    ),
    headlineSmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 22.sp,
        lineHeight = 28.sp
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp
    ),
    bodyLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 15.sp,
        lineHeight = 22.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 16.sp
    ),
    labelSmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Medium,
        fontSize = 11.sp,
        lineHeight = 14.sp
    )
)

@Composable
fun AetrixTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = AetrixDarkColorScheme,
        typography = AetrixTypography,
        content = content
    )
}
