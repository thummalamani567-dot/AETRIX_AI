package com.aetrix.ai

import android.app.Application
import com.aetrix.ai.domain.AppContainer

class AetrixApplication : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}
