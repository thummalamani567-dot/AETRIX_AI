package com.aetrix.ai.domain

import android.content.Context
import com.aetrix.ai.data.local.AetrixPreferences
import com.aetrix.ai.network.AetrixApiClient

class AppContainer(context: Context) {
    val prefs = AetrixPreferences(context.applicationContext)
    val apiClient = AetrixApiClient(
        baseUrlProvider = { prefs.loadSettings().backendBaseUrl }
    )
}
