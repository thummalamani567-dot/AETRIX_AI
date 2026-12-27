package com.aetrix.ai.navigation

import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.aetrix.ai.domain.AppContainer
import com.aetrix.ai.models.Conversation
import com.aetrix.ai.models.ToolType
import com.aetrix.ai.presentation.components.AetrixBottomBar
import com.aetrix.ai.presentation.screens.AccountScreen
import com.aetrix.ai.presentation.screens.ChatScreen
import com.aetrix.ai.presentation.screens.FeaturesScreen
import com.aetrix.ai.presentation.screens.HistoryScreen
import com.aetrix.ai.presentation.screens.LoginScreen
import com.aetrix.ai.presentation.screens.SignUpScreen
import com.aetrix.ai.presentation.screens.ToolWorkspaceScreen
import com.aetrix.ai.presentation.theme.AetrixBg
import kotlinx.coroutines.launch

@Composable
fun AetrixNavHost(container: AppContainer) {
    val navController = rememberNavController()
    val scope = rememberCoroutineScope()

    var activeSession by remember { mutableStateOf(container.authRepository.getActiveSession()) }
    var conversations by remember { mutableStateOf(container.chatRepository.loadConversations()) }
    var activeConversation by remember {
        mutableStateOf(conversations.firstOrNull() ?: Conversation())
    }

    fun persistConversation(updated: Conversation) {
        activeConversation = updated
        val remaining = conversations.filterNot { it.id == updated.id }
        val next = (listOf(updated) + remaining).sortedByDescending { it.updatedAtMs }
        conversations = next
        container.chatRepository.saveConversations(next)
    }

    val startDestination = if (activeSession != null) "chat" else "login"
    val backStack by navController.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route ?: startDestination
    val showBottomBar = activeSession != null && currentRoute in setOf("chat", "features", "history", "account")

    Scaffold(
        containerColor = AetrixBg,
        modifier = Modifier
            .fillMaxSize()
            .background(AetrixBg)
            .safeDrawingPadding(),
        bottomBar = {
            if (showBottomBar) {
                AetrixBottomBar(
                    currentRoute = currentRoute,
                    onNavigate = { route ->
                        if (route != currentRoute) {
                            navController.navigate(route) {
                                popUpTo("chat") { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        }
                    }
                )
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            NavHost(
                navController = navController,
                startDestination = startDestination,
                enterTransition = { fadeIn(tween(180)) + slideInHorizontally(tween(180)) { it / 16 } },
                exitTransition = { fadeOut(tween(140)) + slideOutHorizontally(tween(140)) { -it / 16 } }
            ) {
                composable("login") {
                    LoginScreen(
                        authRepository = container.authRepository,
                        onAuthenticated = { session ->
                            activeSession = session
                            navController.navigate("chat") {
                                popUpTo("login") { inclusive = true }
                            }
                        },
                        onNavigateToSignUp = { navController.navigate("signup") }
                    )
                }

                composable("signup") {
                    SignUpScreen(
                        authRepository = container.authRepository,
                        onAuthenticated = { session ->
                            activeSession = session
                            navController.navigate("chat") {
                                popUpTo("login") { inclusive = true }
                            }
                        },
                        onNavigateToLogin = { navController.popBackStack() }
                    )
                }

                composable("chat") {
                    ChatScreen(
                        chatRepository = container.chatRepository,
                        activeConversation = activeConversation,
                        onConversationUpdated = { persistConversation(it) },
                        onNewChat = { activeConversation = Conversation() }
                    )
                }

                composable("features") {
                    FeaturesScreen(
                        onOpenTool = { tool -> navController.navigate("tool/${tool.id}") }
                    )
                }

                composable("tool/{toolId}") { entry ->
                    val id = entry.arguments?.getString("toolId")
                    val tool = ToolType.entries.firstOrNull { it.id == id } ?: ToolType.TRANSLATE
                    ToolWorkspaceScreen(
                        tool = tool,
                        toolsRepository = container.toolsRepository,
                        onBack = { navController.popBackStack() }
                    )
                }

                composable("history") {
                    HistoryScreen(
                        conversations = conversations,
                        onOpenConversation = { conv ->
                            activeConversation = conv
                            navController.navigate("chat") {
                                popUpTo("chat") { inclusive = true }
                            }
                        },
                        onDeleteConversation = { id ->
                            val next = conversations.filterNot { it.id == id }
                            conversations = next
                            container.chatRepository.saveConversations(next)
                            if (activeConversation.id == id) {
                                activeConversation = next.firstOrNull() ?: Conversation()
                            }
                        }
                    )
                }

                composable("account") {
                    val user = activeSession?.user
                    if (user != null) {
                        AccountScreen(
                            user = user,
                            chatRepository = container.chatRepository,
                            onClearAllHistory = {
                                conversations = emptyList()
                                activeConversation = Conversation()
                                container.chatRepository.clearConversations()
                            },
                            onLogout = {
                                scope.launch {
                                    container.authRepository.logout()
                                    activeSession = null
                                    navController.navigate("login") {
                                        popUpTo(0) { inclusive = true }
                                    }
                                }
                            }
                        )
                    }
                }
            }
        }
    }
}
