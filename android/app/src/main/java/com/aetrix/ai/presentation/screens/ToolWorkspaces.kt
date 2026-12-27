package com.aetrix.ai.presentation.screens

import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aetrix.ai.models.ApiResult
import com.aetrix.ai.models.ToolType
import com.aetrix.ai.presentation.components.AetrixMarkdownText
import com.aetrix.ai.presentation.theme.AetrixBg
import com.aetrix.ai.presentation.theme.AetrixBlue
import com.aetrix.ai.presentation.theme.AetrixBorder
import com.aetrix.ai.presentation.theme.AetrixContainer
import com.aetrix.ai.presentation.theme.AetrixError
import com.aetrix.ai.presentation.theme.AetrixSurfaceLow
import com.aetrix.ai.presentation.theme.AetrixTextBright
import com.aetrix.ai.presentation.theme.AetrixTextMuted
import com.aetrix.ai.repository.ToolsRepository
import kotlinx.coroutines.launch

@Composable
fun ToolWorkspaceScreen(
    tool: ToolType,
    toolsRepository: ToolsRepository,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val clipboard = LocalClipboardManager.current
    val scope = rememberCoroutineScope()

    var inputA by remember(tool) { mutableStateOf("") }
    var inputB by remember(tool) { mutableStateOf("") }
    var inputC by remember(tool) { mutableStateOf("") }
    var inputD by remember(tool) { mutableStateOf("") }
    var inputE by remember(tool) { mutableStateOf("") }

    var selectedOption by remember(tool) {
        mutableStateOf(
            when (tool) {
                ToolType.TRANSLATE -> "Telugu"
                ToolType.CODY -> "Debug"
                ToolType.CODE_GEN -> "Python"
                ToolType.STUDY -> "Beginner"
                else -> "General"
            }
        )
    }
    var selectedLang by remember(tool) { mutableStateOf("Python") }
    var includeComments by remember(tool) { mutableStateOf(true) }
    var optimize by remember(tool) { mutableStateOf(true) }
    var explain by remember(tool) { mutableStateOf(true) }
    var errorHandling by remember(tool) { mutableStateOf(true) }

    var loading by remember(tool) { mutableStateOf(false) }
    var resultText by remember(tool) { mutableStateOf("") }
    var errorText by remember(tool) { mutableStateOf<String?>(null) }

    fun execute(action: suspend () -> ApiResult<String>) {
        if (loading) return
        loading = true
        errorText = null
        scope.launch {
            when (val res = action()) {
                is ApiResult.Success -> resultText = res.data
                is ApiResult.Error -> errorText = res.message
            }
            loading = false
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(AetrixBg)
            .imePadding()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(AetrixSurfaceLow)
                .padding(horizontal = 8.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back", tint = AetrixTextBright)
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(tool.title, color = AetrixTextBright, fontWeight = FontWeight.SemiBold, fontSize = 17.sp)
                Text(tool.description, color = AetrixTextMuted, fontSize = 12.sp)
            }
        }

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            when (tool) {
                ToolType.TRANSLATE -> {
                    ChipRow(
                        options = listOf("Telugu", "English", "Hindi", "Tamil", "Spanish", "French"),
                        selected = selectedOption,
                        onSelect = { selectedOption = it }
                    )
                    ToolTextField(inputA, { inputA = it }, "Text to translate", minLines = 4)
                    ActionButton("Translate to $selectedOption", loading) {
                        if (inputA.isBlank()) errorText = "Enter text to translate."
                        else execute { toolsRepository.translate(inputA, selectedOption) }
                    }
                }

                ToolType.SUMMARIZER -> {
                    ToolTextField(inputA, { inputA = it }, "Paste article, notes, or text to summarize", minLines = 6)
                    ActionButton("Summarize Now", loading) {
                        if (inputA.isBlank()) errorText = "Paste text to summarize."
                        else execute { toolsRepository.summarize(inputA) }
                    }
                }

                ToolType.CODY -> {
                    ChipRow(
                        options = listOf("Debug", "Explain", "Refactor", "Write"),
                        selected = selectedOption,
                        onSelect = { selectedOption = it }
                    )
                    ChipRow(
                        options = listOf("Python", "Kotlin", "JavaScript", "TypeScript", "Java", "C++"),
                        selected = selectedLang,
                        onSelect = { selectedLang = it }
                    )
                    ToolTextField(inputA, { inputA = it }, "Describe your coding issue or paste code", minLines = 5)
                    ActionButton("Run Cody Helper AI", loading) {
                        if (inputA.isBlank()) errorText = "Enter code or a question."
                        else execute { toolsRepository.codyHelper(inputA, selectedLang, selectedOption) }
                    }
                }

                ToolType.RESUME -> {
                    ToolTextField(inputA, { inputA = it }, "Full Name", minLines = 1)
                    ToolTextField(inputB, { inputB = it }, "Target Job Role", minLines = 1)
                    ToolTextField(inputC, { inputC = it }, "Experience & Projects", minLines = 3)
                    ToolTextField(inputD, { inputD = it }, "Key Skills (comma-separated)", minLines = 2)
                    ToolTextField(inputE, { inputE = it }, "Education", minLines = 2)
                    ActionButton("Generate Resume", loading) {
                        if (inputA.isBlank() || inputB.isBlank()) errorText = "Enter at least your name and target role."
                        else execute { toolsRepository.buildResume(inputA, inputB, inputC, inputD, inputE) }
                    }
                }

                ToolType.PDF -> {
                    ToolTextField(inputA, { inputA = it }, "Document name (e.g. Report.pdf)", minLines = 1)
                    ToolTextField(inputB, { inputB = it }, "Paste PDF text or document excerpt", minLines = 5)
                    ToolTextField(inputC, { inputC = it }, "Optional question about this document", minLines = 2)
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Button(
                            onClick = {
                                if (inputB.isBlank()) errorText = "Paste document text to analyze."
                                else execute {
                                    toolsRepository.summarizePdf(
                                        inputA.ifBlank { "Document.pdf" },
                                        "${inputB.length} chars",
                                        inputB
                                    )
                                }
                            },
                            enabled = !loading,
                            colors = ButtonDefaults.buttonColors(containerColor = AetrixBlue),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f)
                        ) { Text("Summarize") }

                        Button(
                            onClick = {
                                if (inputB.isBlank() || inputC.isBlank()) errorText = "Enter document text and a question."
                                else execute { toolsRepository.askPdf(inputA.ifBlank { "Document.pdf" }, inputB, inputC) }
                            },
                            enabled = !loading,
                            colors = ButtonDefaults.buttonColors(containerColor = AetrixContainer),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier
                                .weight(1f)
                                .border(1.dp, AetrixBorder, RoundedCornerShape(14.dp))
                        ) { Text("Ask PDF", color = AetrixTextBright) }
                    }
                }

                ToolType.CODE_GEN -> {
                    ChipRow(
                        options = listOf("Python", "Kotlin", "TypeScript", "Java", "SQL", "HTML/CSS"),
                        selected = selectedLang,
                        onSelect = { selectedLang = it }
                    )
                    ToolTextField(inputA, { inputA = it }, "Describe the program or feature to generate", minLines = 4)
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        ToggleOption("Comments", includeComments) { includeComments = it }
                        ToggleOption("Optimize", optimize) { optimize = it }
                    }
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        ToggleOption("Explain", explain) { explain = it }
                        ToggleOption("Errors", errorHandling) { errorHandling = it }
                    }
                    ActionButton("Generate $selectedLang Code", loading) {
                        if (inputA.isBlank()) errorText = "Describe what code you want to generate."
                        else execute {
                            toolsRepository.generateCode(
                                inputA, selectedLang, includeComments, optimize, explain, errorHandling
                            )
                        }
                    }
                }

                ToolType.STUDY -> {
                    ChipRow(
                        options = listOf("Beginner", "Intermediate", "Exam Prep", "Advanced"),
                        selected = selectedOption,
                        onSelect = { selectedOption = it }
                    )
                    ToolTextField(inputA, { inputA = it }, "Enter a topic, concept, or question", minLines = 4)
                    ActionButton("Explain & Practice", loading) {
                        if (inputA.isBlank()) errorText = "Enter a study topic or question."
                        else execute { toolsRepository.studyHelp(inputA, selectedOption) }
                    }
                }
            }

            if (errorText != null) {
                Text(errorText!!, color = AetrixError, fontSize = 13.sp)
            }

            if (loading) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(vertical = 12.dp),
                    horizontalArrangement = Arrangement.Center,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    CircularProgressIndicator(color = AetrixBlue, strokeWidth = 2.dp, modifier = Modifier.size(22.dp))
                    Spacer(Modifier.size(10.dp))
                    Text("Generating with Aetrix AI...", color = AetrixTextMuted, fontSize = 14.sp)
                }
            }

            if (resultText.isNotBlank()) {
                Surface(
                    color = AetrixContainer,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, AetrixBorder, RoundedCornerShape(16.dp))
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Result", color = AetrixBlue, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                            IconButton(
                                onClick = {
                                    clipboard.setText(AnnotatedString(resultText))
                                    Toast.makeText(context, "Copied result", Toast.LENGTH_SHORT).show()
                                }
                            ) {
                                Icon(Icons.Rounded.ContentCopy, contentDescription = "Copy result", tint = AetrixTextMuted, modifier = Modifier.size(18.dp))
                            }
                        }
                        AetrixMarkdownText(markdown = resultText)
                    }
                }
            }
        }
    }
}

@Composable
private fun ToolTextField(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    minLines: Int
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        placeholder = { Text(placeholder, color = AetrixTextMuted) },
        minLines = minLines,
        shape = RoundedCornerShape(16.dp),
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = AetrixBlue,
            unfocusedBorderColor = AetrixBorder,
            focusedContainerColor = AetrixContainer,
            unfocusedContainerColor = AetrixContainer,
            focusedTextColor = AetrixTextBright,
            unfocusedTextColor = AetrixTextBright
        ),
        modifier = Modifier.fillMaxWidth()
    )
}

@Composable
private fun ChipRow(options: List<String>, selected: String, onSelect: (String) -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .horizontalScroll(rememberScrollState()),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        options.forEach { option ->
            val active = option == selected
            Text(
                text = option,
                color = if (active) Color.White else AetrixTextMuted,
                fontSize = 13.sp,
                fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal,
                modifier = Modifier
                    .clip(RoundedCornerShape(12.dp))
                    .background(if (active) AetrixBlue else AetrixContainer)
                    .border(1.dp, if (active) AetrixBlue else AetrixBorder, RoundedCornerShape(12.dp))
                    .clickable { onSelect(option) }
                    .padding(horizontal = 14.dp, vertical = 8.dp)
            )
        }
    }
}

@Composable
private fun ToggleOption(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier.clickable { onChange(!checked) }
    ) {
        Checkbox(
            checked = checked,
            onCheckedChange = onChange,
            colors = CheckboxDefaults.colors(checkedColor = AetrixBlue)
        )
        Text(label, color = AetrixTextBright, fontSize = 13.sp)
    }
}

@Composable
private fun ActionButton(label: String, loading: Boolean, onClick: () -> Unit) {
    Button(
        onClick = onClick,
        enabled = !loading,
        shape = RoundedCornerShape(14.dp),
        colors = ButtonDefaults.buttonColors(containerColor = AetrixBlue),
        modifier = Modifier
            .fillMaxWidth()
            .height(50.dp)
    ) {
        Text(label, fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
    }
}
