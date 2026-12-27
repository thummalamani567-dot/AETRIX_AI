package com.aetrix.ai.domain

object ToolPromptBuilder {
    fun translatePrompt(text: String, targetLanguage: String): String =
        "Translate the following text into $targetLanguage. Detect the source language. Output ONLY the translated string without any quotation marks, explanations, or preamble: \"$text\""

    fun summarizerPrompt(sourceText: String): String =
        """
        You are a professional document summarizer. Summarize the following text into a clean, well-formatted paragraph of about 80-120 words. Then, list exactly 4 key takeaways as bullet points starting with *.

        Text to summarize: "$sourceText"
        """.trimIndent()

    fun codyHelperPrompt(
        task: String,
        language: String,
        mode: String
    ): String =
        """
        You are Cody Helper AI inside Aetrix AI. Mode: $mode. Language: $language.
        Provide clean, well-commented code (in fenced markdown code blocks), explain the key logic clearly, identify any bugs or improvements, and list 2-3 optimization tips.

        Request:
        $task
        """.trimIndent()

    fun resumePrompt(
        fullName: String,
        targetRole: String,
        experience: String,
        skills: String,
        education: String
    ): String =
        """
        Create a clean, ATS-friendly professional resume in Markdown for:
        - Name: $fullName
        - Target Role: $targetRole
        - Experience / Projects: $experience
        - Skills: $skills
        - Education: $education

        Include a strong professional summary, crisp bullet points with impact, skills grouped logically, and education.
        """.trimIndent()

    fun pdfQuestionPrompt(docName: String, docContent: String, question: String): String =
        """
        You are a professional PDF Assistant analyzing "$docName".
        Document content excerpt:
        "${docContent.take(6000)}"

        Answer this question accurately and concisely based on the document: "$question"
        """.trimIndent()

    fun codeGenPrompt(
        prompt: String,
        language: String,
        includeComments: Boolean,
        optimize: Boolean,
        explain: Boolean,
        errorHandling: Boolean
    ): String =
        """
        Generate production-ready $language code for the following request.
        Options:
        - Comments: $includeComments
        - Optimize performance: $optimize
        - Include explanation after code: $explain
        - Include error handling: $errorHandling

        Request: "$prompt"
        """.trimIndent()

    fun studyHelperPrompt(topicOrQuestion: String, level: String): String =
        """
        You are Aetrix Study Helper AI. Explain the following for a $level learner using simple language, structured steps, a real-world example, and 2 quick practice questions with answers at the end.

        Topic / Question: "$topicOrQuestion"
        """.trimIndent()
}
