package com.aetrix.ai.presentation.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aetrix.ai.models.ApiResult
import com.aetrix.ai.models.AuthSession
import com.aetrix.ai.presentation.components.AetrixLogoBadge
import com.aetrix.ai.presentation.theme.AetrixBg
import com.aetrix.ai.presentation.theme.AetrixBlue
import com.aetrix.ai.presentation.theme.AetrixBorder
import com.aetrix.ai.presentation.theme.AetrixContainer
import com.aetrix.ai.presentation.theme.AetrixError
import com.aetrix.ai.presentation.theme.AetrixTextBright
import com.aetrix.ai.presentation.theme.AetrixTextMuted
import com.aetrix.ai.repository.AuthRepository
import kotlinx.coroutines.launch

@Composable
fun LoginScreen(
    authRepository: AuthRepository,
    onAuthenticated: (AuthSession) -> Unit,
    onNavigateToSignUp: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(Color(0xFF10213D), AetrixBg, AetrixBg)
                )
            )
            .imePadding()
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 48.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            AetrixLogoBadge(sizeDp = 58)
            Spacer(Modifier.height(18.dp))
            Text("Welcome back", color = AetrixTextBright, fontSize = 28.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(6.dp))
            Text("Sign in to continue to Aetrix AI", color = AetrixTextMuted, fontSize = 14.sp)

            Spacer(Modifier.height(32.dp))

            AetrixInputField(value = email, onValueChange = { email = it }, label = "Email")
            Spacer(Modifier.height(14.dp))
            AetrixInputField(
                value = password,
                onValueChange = { password = it },
                label = "Password",
                isPassword = true
            )

            if (errorMsg != null) {
                Spacer(Modifier.height(12.dp))
                Text(errorMsg!!, color = AetrixError, fontSize = 13.sp, modifier = Modifier.fillMaxWidth())
            }

            Spacer(Modifier.height(22.dp))

            Button(
                onClick = {
                    if (email.isBlank() || password.isBlank()) {
                        errorMsg = "Please enter your email and password."
                        return@Button
                    }
                    loading = true
                    errorMsg = null
                    scope.launch {
                        when (val result = authRepository.login(email, password)) {
                            is ApiResult.Success -> onAuthenticated(result.data)
                            is ApiResult.Error -> errorMsg = result.message
                        }
                        loading = false
                    }
                },
                enabled = !loading,
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = AetrixBlue),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
            ) {
                if (loading) {
                    CircularProgressIndicator(color = Color.White, strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
                } else {
                    Text("Sign In", fontWeight = FontWeight.SemiBold, fontSize = 15.5.sp)
                }
            }

            Spacer(Modifier.height(12.dp))

            OutlinedButton(
                onClick = { onAuthenticated(authRepository.continueAsGuest()) },
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
            ) {
                Text("Continue as Guest", color = AetrixTextBright)
            }

            Spacer(Modifier.height(22.dp))
            Text(
                text = "Don't have an account? Sign Up",
                color = AetrixBlue,
                fontWeight = FontWeight.Medium,
                modifier = Modifier.clickable { onNavigateToSignUp() }
            )
        }
    }
}

@Composable
fun SignUpScreen(
    authRepository: AuthRepository,
    onAuthenticated: (AuthSession) -> Unit,
    onNavigateToLogin: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var fullName by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var statusMsg by remember { mutableStateOf<String?>(null) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(Color(0xFF10213D), AetrixBg, AetrixBg)
                )
            )
            .imePadding()
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 48.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            AetrixLogoBadge(sizeDp = 58)
            Spacer(Modifier.height(18.dp))
            Text("Create Account", color = AetrixTextBright, fontSize = 28.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(6.dp))
            Text("Start building & learning with Aetrix AI", color = AetrixTextMuted, fontSize = 14.sp)

            Spacer(Modifier.height(30.dp))

            AetrixInputField(value = fullName, onValueChange = { fullName = it }, label = "Full Name")
            Spacer(Modifier.height(14.dp))
            AetrixInputField(value = email, onValueChange = { email = it }, label = "Email")
            Spacer(Modifier.height(14.dp))
            AetrixInputField(
                value = password,
                onValueChange = { password = it },
                label = "Password (6+ characters)",
                isPassword = true
            )

            if (statusMsg != null) {
                Spacer(Modifier.height(12.dp))
                Text(statusMsg!!, color = AetrixError, fontSize = 13.sp, modifier = Modifier.fillMaxWidth())
            }

            Spacer(Modifier.height(22.dp))

            Button(
                onClick = {
                    if (fullName.isBlank() || email.isBlank() || password.length < 6) {
                        statusMsg = "Enter your name, a valid email, and a password of 6+ characters."
                        return@Button
                    }
                    loading = true
                    statusMsg = null
                    scope.launch {
                        when (val result = authRepository.signUp(fullName, email, password)) {
                            is ApiResult.Success -> onAuthenticated(result.data)
                            is ApiResult.Error -> statusMsg = result.message
                        }
                        loading = false
                    }
                },
                enabled = !loading,
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = AetrixBlue),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
            ) {
                if (loading) {
                    CircularProgressIndicator(color = Color.White, strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
                } else {
                    Text("Sign Up", fontWeight = FontWeight.SemiBold, fontSize = 15.5.sp)
                }
            }

            Spacer(Modifier.height(20.dp))
            Text(
                text = "Already have an account? Sign In",
                color = AetrixBlue,
                fontWeight = FontWeight.Medium,
                modifier = Modifier.clickable { onNavigateToLogin() }
            )
        }
    }
}

@Composable
private fun AetrixInputField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    isPassword: Boolean = false
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label) },
        singleLine = true,
        visualTransformation = if (isPassword) PasswordVisualTransformation() else androidx.compose.ui.text.input.VisualTransformation.None,
        shape = RoundedCornerShape(16.dp),
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = AetrixBlue,
            unfocusedBorderColor = AetrixBorder,
            focusedContainerColor = AetrixContainer,
            unfocusedContainerColor = AetrixContainer,
            focusedTextColor = AetrixTextBright,
            unfocusedTextColor = AetrixTextBright,
            focusedLabelColor = AetrixBlue,
            unfocusedLabelColor = AetrixTextMuted
        ),
        modifier = Modifier.fillMaxWidth()
    )
}
