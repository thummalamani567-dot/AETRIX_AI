package com.aetrix.ai.repository

import com.aetrix.ai.data.SecureSessionStore
import com.aetrix.ai.models.ApiResult
import com.aetrix.ai.models.AuthSession
import com.aetrix.ai.models.AuthUser
import com.aetrix.ai.network.SupabaseAuthClient

class AuthRepository(
    private val supabaseAuthClient: SupabaseAuthClient,
    private val sessionStore: SecureSessionStore
) {
    fun getActiveSession(): AuthSession? = sessionStore.loadSession()

    fun isSupabaseConfigured(): Boolean = supabaseAuthClient.isConfigured()

    suspend fun login(email: String, password: String): ApiResult<AuthSession> {
        val result = supabaseAuthClient.signInWithEmail(email, password)
        if (result is ApiResult.Success) {
            sessionStore.saveSession(result.data)
        }
        return result
    }

    suspend fun signUp(fullName: String, email: String, password: String): ApiResult<AuthSession> {
        val result = supabaseAuthClient.signUpWithEmail(fullName, email, password)
        if (result is ApiResult.Success) {
            sessionStore.saveSession(result.data)
        }
        return result
    }

    fun continueAsGuest(): AuthSession {
        val guest = AuthSession(
            accessToken = "guest-${System.currentTimeMillis()}",
            user = AuthUser(
                id = "guest",
                email = "guest@aetrix.local",
                displayName = "Guest User",
                provider = "guest",
                isGuest = true
            )
        )
        sessionStore.saveSession(guest)
        return guest
    }

    suspend fun logout() {
        val session = sessionStore.loadSession()
        if (session != null && !session.user.isGuest) {
            supabaseAuthClient.signOut(session.accessToken)
        }
        sessionStore.clearSession()
    }
}
