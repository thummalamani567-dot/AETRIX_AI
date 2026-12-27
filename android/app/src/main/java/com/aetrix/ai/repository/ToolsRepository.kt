package com.aetrix.ai.repository

import com.aetrix.ai.domain.ToolPromptBuilder
import com.aetrix.ai.models.ApiResult
import com.aetrix.ai.network.AetrixApiClient

class ToolsRepository(
    private val apiClient: AetrixApiClient
) {
    suspend fun translate(text: String, targetLanguage: String): ApiResult<String> =
        apiClient.generateSingleReply(ToolPromptBuilder.translatePrompt(text, targetLanguage))

    suspend fun summarize(sourceText: String): ApiResult<String> =
        apiClient.generateSingleReply(ToolPromptBuilder.summarizerPrompt(sourceText))

    suspend fun codyHelper(task: String, language: String, mode: String): ApiResult<String> =
        apiClient.generateSingleReply(ToolPromptBuilder.codyHelperPrompt(task, language, mode))

    suspend fun buildResume(
        fullName: String,
        targetRole: String,
        experience: String,
        skills: String,
        education: String
    ): ApiResult<String> = apiClient.generateSingleReply(
        ToolPromptBuilder.resumePrompt(fullName, targetRole, experience, skills, education)
    )

    suspend fun summarizePdf(name: String, sizeLabel: String, content: String): ApiResult<String> =
        apiClient.summarizePdf(name, sizeLabel, content)

    suspend fun askPdf(docName: String, docContent: String, question: String): ApiResult<String> =
        apiClient.generateSingleReply(ToolPromptBuilder.pdfQuestionPrompt(docName, docContent, question))

    suspend fun generateCode(
        prompt: String,
        language: String,
        includeComments: Boolean,
        optimize: Boolean,
        explain: Boolean,
        errorHandling: Boolean
    ): ApiResult<String> = apiClient.generateSingleReply(
        ToolPromptBuilder.codeGenPrompt(
            prompt, language, includeComments, optimize, explain, errorHandling
        )
    )

    suspend fun studyHelp(topic: String, level: String): ApiResult<String> =
        apiClient.generateSingleReply(ToolPromptBuilder.studyHelperPrompt(topic, level))
}
