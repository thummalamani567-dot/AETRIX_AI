package com.aetrix.ai.domain

import com.aetrix.ai.data.model.AiFeatureChip
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

data class ToolCatalogItem(
    val id: String,
    val name: String,
    val desc: String,
    val systemPrompt: String,
    val accentHex: Long,
    val placeholder: String
)

object AetrixCatalog {

    val TONE_OPTIONS = listOf("Friendly", "Professional", "Concise", "Creative", "Tutor")

    val PROJECT_CATEGORIES = listOf("AI Development", "Data Engineering", "Design", "General")

    val LANGUAGES = listOf(
        "english" to "English (United States)",
        "spanish" to "Español (España)",
        "french" to "Français (France)",
        "japanese" to "日本語 (日本)"
    )

    val HOME_AI_FEATURES = listOf(
        AiFeatureChip(
            id = "code",
            label = "Code Helper",
            description = "Write, fix & explain code",
            placeholder = "Paste code or describe what to build...",
            instruction = "Act as an expert software engineer. Return concise, clean, production-ready code with brief explanations."
        ),
        AiFeatureChip(
            id = "translate",
            label = "Translator",
            description = "Instant direct translation",
            placeholder = "Enter text and target language...",
            instruction = "Act as a fast translator. Return ONLY the direct translation without extra commentary or breakdowns."
        ),
        AiFeatureChip(
            id = "summarize",
            label = "Summarizer",
            description = "Clear key points & recap",
            placeholder = "Paste text or notes to summarize...",
            instruction = "Summarize clearly and concisely using short headings and crisp bullet points."
        ),
        AiFeatureChip(
            id = "study",
            label = "Study Tutor",
            description = "Simple step-by-step learning",
            placeholder = "What topic would you like to learn?",
            instruction = "Act as a friendly tutor. Explain concepts clearly with simple examples and keep it concise."
        ),
        AiFeatureChip(
            id = "write",
            label = "Writer",
            description = "Emails, essays & captions",
            placeholder = "What should I draft for you?",
            instruction = "Act as a sharp writer. Produce polished, natural, ready-to-use copy immediately."
        ),
        AiFeatureChip(
            id = "ideas",
            label = "Brainstorm",
            description = "Fast creative ideas & plans",
            placeholder = "Share your goal or topic...",
            instruction = "Provide crisp, high-impact ideas and actionable steps right away."
        )
    )

    val ALL_TOOLS = listOf(
        ToolCatalogItem(
            id = "chat",
            name = "AI Chat",
            desc = "Smart conversations for anything",
            systemPrompt = "You are Aetrix AI, a helpful, clear, proactive assistant.",
            accentHex = 0xFF9333EA,
            placeholder = "Ask anything..."
        ),
        ToolCatalogItem(
            id = "translate",
            name = "Translate AI",
            desc = "Translate text in 100+ languages",
            systemPrompt = "Act as Translate AI. Return accurate, natural translations clearly and concisely.",
            accentHex = 0xFF2563EB,
            placeholder = "Enter text to translate..."
        ),
        ToolCatalogItem(
            id = "summarizer",
            name = "Summarizer AI",
            desc = "Summarize any text instantly",
            systemPrompt = "Act as Summarizer AI. Provide concise executive summaries with key bullet points.",
            accentHex = 0xFF059669,
            placeholder = "Paste text or notes to summarize..."
        ),
        ToolCatalogItem(
            id = "cody",
            name = "Cody Helper AI",
            desc = "Generate, debug & explain code",
            systemPrompt = "Act as Cody Helper AI, a senior software engineer. Help generate, debug, refactor, and explain code clearly.",
            accentHex = 0xFF4F46E5,
            placeholder = "Paste code or describe a bug..."
        ),
        ToolCatalogItem(
            id = "resume",
            name = "Resume AI",
            desc = "Create professional resumes",
            systemPrompt = "Act as Resume AI. Craft crisp, ATS-friendly resume bullets, summaries, and career documents.",
            accentHex = 0xFFEA580C,
            placeholder = "Describe your role, experience, or paste a resume..."
        ),
        ToolCatalogItem(
            id = "pdf",
            name = "PDF Assistant AI",
            desc = "Ask, analyze & summarize PDFs",
            systemPrompt = "Act as PDF Assistant AI. Analyze documents, extract findings, and answer follow-up questions clearly.",
            accentHex = 0xFFDC2626,
            placeholder = "Ask a question about your document..."
        ),
        ToolCatalogItem(
            id = "code-gen",
            name = "Generate Code AI",
            desc = "Generate code in any programming language",
            systemPrompt = "Act as Generate Code AI. Return clean, working, well-structured code with brief usage instructions.",
            accentHex = 0xFF0D9488,
            placeholder = "Describe what code to generate..."
        ),
        ToolCatalogItem(
            id = "study",
            name = "Study Helper AI",
            desc = "Learn, solve & understand better",
            systemPrompt = "Act as Study Helper AI. Break down concepts step by step with simple examples, quizzes, and clear explanations.",
            accentHex = 0xFF0284C7,
            placeholder = "What topic or problem are you studying?"
        )
    )

    fun toolById(id: String): ToolCatalogItem =
        ALL_TOOLS.firstOrNull { it.id == id } ?: ALL_TOOLS.first()

    fun weekdayGreeting(): String {
        val days = arrayOf("Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday")
        val idx = (Calendar.getInstance().get(Calendar.DAY_OF_WEEK) - 1).coerceIn(0, 6)
        return "Happy ${days[idx]}"
    }

    fun formatCurrentTime(): String =
        SimpleDateFormat("h:mm a", Locale.getDefault()).format(Date())

    fun formatTodayIso(): String =
        SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(Date())

    fun formatHistoryTimestamp(timestamp: Long): String {
        val cal = Calendar.getInstance().apply { timeInMillis = timestamp }
        val now = Calendar.getInstance()
        return if (
            cal.get(Calendar.YEAR) == now.get(Calendar.YEAR) &&
            cal.get(Calendar.DAY_OF_YEAR) == now.get(Calendar.DAY_OF_YEAR)
        ) {
            SimpleDateFormat("h:mm a", Locale.getDefault()).format(Date(timestamp))
        } else {
            now.add(Calendar.DAY_OF_YEAR, -1)
            if (
                cal.get(Calendar.YEAR) == now.get(Calendar.YEAR) &&
                cal.get(Calendar.DAY_OF_YEAR) == now.get(Calendar.DAY_OF_YEAR)
            ) {
                "Yesterday"
            } else {
                SimpleDateFormat("MMM d", Locale.getDefault()).format(Date(timestamp))
            }
        }
    }
}
