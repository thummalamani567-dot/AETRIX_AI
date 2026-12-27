package com.aetrix.ai.utils

import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

object FormatUtils {
    fun currentTimeLabel(): String {
        return SimpleDateFormat("hh:mm a", Locale.getDefault()).format(Date())
    }

    fun titleFromMessage(text: String): String {
        val clean = text.trim().replace("\n", " ")
        return if (clean.length > 38) clean.take(38) + "..." else clean.ifEmpty { "New Chat" }
    }
}
