package com.aetrix.ai

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.ui.graphics.toArgb
import com.aetrix.ai.navigation.AetrixNavHost
import com.aetrix.ai.presentation.theme.AetrixAITheme
import com.aetrix.ai.presentation.theme.AetrixBg

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(AetrixBg.toArgb()),
            navigationBarStyle = SystemBarStyle.dark(AetrixBg.toArgb())
        )
        val container = (application as AetrixApplication).container
        setContent {
            AetrixAITheme {
                AetrixNavHost(container = container)
            }
        }
    }
}
