package com.aetrix.ai.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.PersonOutline
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import com.aetrix.ai.BuildConfig
import com.aetrix.ai.ui.components.AetrixCloudAvatar
import com.aetrix.ai.ui.components.AetrixWordmark
import com.aetrix.ai.ui.state.AuthUiState
import com.aetrix.ai.ui.theme.AetrixColors
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun SplashScreen(onFinished: () -> Unit) {
    LaunchedEffect(Unit) {
        delay(900)
        onFinished()
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(Color(0xFF14213A), AetrixColors.Background, AetrixColors.Background)
                )
            ),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            AetrixCloudAvatar(size = 104.dp, floating = true)
            Spacer(modifier = Modifier.height(14.dp))
            AetrixWordmark(fontSize = 30, showTagline = true)
        }
    }
}

/**
 * Login screen strictly exposing two authentication options matching the web app:
 * 1. Continue with Google (Credential Manager / OAuth Web Client ID)
 * 2. Continue as Guest
 */
@Composable
fun LoginScreen(
    authState: AuthUiState,
    onGoogleSignInSuccess: (email: String, name: String, photoUrl: String) -> Unit,
    onGuestContinue: () -> Unit,
    onAuthLoading: (Boolean) -> Unit,
    onAuthError: (String?) -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(Color(0xFF15223D), AetrixColors.Background, AetrixColors.Background)
                )
            )
            .padding(horizontal = 24.dp),
        contentAlignment = Alignment.Center
    ) {
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(28.dp),
            color = AetrixColors.SurfaceLow.copy(alpha = 0.96f),
            border = BorderStroke(1.dp, AetrixColors.Border)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 24.dp, vertical = 32.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                AetrixCloudAvatar(size = 84.dp, floating = true)
                Spacer(modifier = Modifier.height(12.dp))
                AetrixWordmark(fontSize = 26, showTagline = true)
                Spacer(modifier = Modifier.height(24.dp))

                Text(
                    text = "Welcome back",
                    color = AetrixColors.TextPrimary,
                    fontSize = 18.sp,
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Sign in with Google or continue as a guest.",
                    color = AetrixColors.TextMuted,
                    fontSize = 13.5.sp,
                    textAlign = TextAlign.Center
                )

                if (!authState.error.isNullOrBlank()) {
                    Spacer(modifier = Modifier.height(14.dp))
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = AetrixColors.ErrorSurface,
                        border = BorderStroke(1.dp, AetrixColors.Error.copy(alpha = 0.5f)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = authState.error,
                            color = Color(0xFFFDA4AF),
                            fontSize = 12.5.sp,
                            modifier = Modifier.padding(12.dp),
                            textAlign = TextAlign.Center
                        )
                    }
                }

                Spacer(modifier = Modifier.height(24.dp))

                // Option 1: Continue with Google
                Button(
                    onClick = {
                        val clientId = BuildConfig.GOOGLE_WEB_CLIENT_ID
                        if (clientId.isBlank()) {
                            onAuthError(
                                "Google Sign-In needs GOOGLE_WEB_CLIENT_ID configured in Gradle properties. You can continue as Guest now."
                            )
                            return@Button
                        }
                        onAuthLoading(true)
                        scope.launch {
                            try {
                                val credentialManager = CredentialManager.create(context)
                                val googleIdOption = GetGoogleIdOption.Builder()
                                    .setFilterByAuthorizedAccounts(false)
                                    .setServerClientId(clientId)
                                    .build()
                                val request = GetCredentialRequest.Builder()
                                    .addCredentialOption(googleIdOption)
                                    .build()
                                val result = credentialManager.getCredential(
                                    request = request,
                                    context = context
                                )
                                val cred = GoogleIdTokenCredential.createFrom(result.credential.data)
                                onGoogleSignInSuccess(
                                    cred.id,
                                    cred.displayName ?: cred.id.substringBefore("@"),
                                    cred.profilePictureUri?.toString().orEmpty()
                                )
                            } catch (_: GetCredentialCancellationException) {
                                onAuthError(null)
                            } catch (_: Exception) {
                                onAuthError("Google sign-in couldn't be completed right now. Try again or continue as Guest.")
                            }
                        }
                    },
                    enabled = !authState.isSigningIn,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp),
                    shape = RoundedCornerShape(50),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color.White,
                        contentColor = Color(0xFF10131B)
                    )
                ) {
                    if (authState.isSigningIn) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(18.dp),
                            strokeWidth = 2.dp,
                            color = AetrixColors.Primary
                        )
                    } else {
                        Icon(
                            imageVector = Icons.Filled.AccountCircle,
                            contentDescription = null,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Text("Continue with Google", fontWeight = FontWeight.SemiBold, fontSize = 14.5.sp)
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                // Option 2: Continue as Guest
                OutlinedButton(
                    onClick = onGuestContinue,
                    enabled = !authState.isSigningIn,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp),
                    shape = RoundedCornerShape(50),
                    border = BorderStroke(1.dp, AetrixColors.Border)
                ) {
                    Icon(
                        imageVector = Icons.Filled.PersonOutline,
                        contentDescription = null,
                        tint = AetrixColors.TextPrimary,
                        modifier = Modifier.size(20.dp)
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Text(
                        "Continue as Guest",
                        color = AetrixColors.TextPrimary,
                        fontWeight = FontWeight.Medium,
                        fontSize = 14.5.sp
                    )
                }
            }
        }
    }
}
