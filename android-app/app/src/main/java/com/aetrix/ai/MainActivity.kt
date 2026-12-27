package com.aetrix.ai

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.lifecycle.viewmodel.compose.viewModel
import com.aetrix.ai.navigation.AetrixNavHost
import com.aetrix.ai.ui.state.AetrixViewModel
import com.aetrix.ai.ui.theme.AetrixTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val appContainer = (application as AetrixApplication).container

        setContent {
            AetrixTheme {
                val vm: AetrixViewModel = viewModel(
                    factory = AetrixViewModel.Factory(
                        prefs = appContainer.prefs,
                        api = appContainer.apiClient
                    )
                )
                AetrixNavHost(viewModel = vm)
            }
        }
    }
}
