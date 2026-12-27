package com.aetrix.ai.navigation

import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.aetrix.ai.ui.components.PrimaryTab
import com.aetrix.ai.ui.screens.AdminApiHubScreen
import com.aetrix.ai.ui.screens.CloudScreen
import com.aetrix.ai.ui.screens.FeaturesHubScreen
import com.aetrix.ai.ui.screens.HomeChatScreen
import com.aetrix.ai.ui.screens.LibraryScreen
import com.aetrix.ai.ui.screens.LoginScreen
import com.aetrix.ai.ui.screens.ProfileScreen
import com.aetrix.ai.ui.screens.ProjectsScreen
import com.aetrix.ai.ui.screens.SettingsScreen
import com.aetrix.ai.ui.screens.SplashScreen
import com.aetrix.ai.ui.screens.ToolWorkspaceScreen
import com.aetrix.ai.ui.state.AetrixViewModel
import com.aetrix.ai.ui.theme.AetrixColors

object Routes {
    const val SPLASH = "splash"
    const val LOGIN = "login"
    const val HOME = "home"
    const val CLOUD = "cloud"
    const val LIBRARY = "library"
    const val FEATURES = "features"
    const val TOOL = "features/{toolId}"
    const val PROJECTS = "projects"
    const val PROFILE = "profile"
    const val SETTINGS = "settings"
    const val API_HUB = "api_hub"

    fun tool(toolId: String) = "features/$toolId"
}

@Composable
fun AetrixNavHost(viewModel: AetrixViewModel) {
    val navController = rememberNavController()
    val snackbarHostState = remember { SnackbarHostState() }

    val authState by viewModel.auth.collectAsState()
    val chatState by viewModel.chat.collectAsState()
    val cloudState by viewModel.cloud.collectAsState()
    val toolsState by viewModel.tools.collectAsState()
    val projects by viewModel.projects.collectAsState()
    val settings by viewModel.settings.collectAsState()
    val toast by viewModel.toast.collectAsState()

    LaunchedEffect(toast) {
        toast?.let { msg ->
            snackbarHostState.showSnackbar(msg)
            viewModel.consumeToast()
        }
    }

    val navigatePrimaryTab: (PrimaryTab) -> Unit = { tab ->
        val route = when (tab) {
            PrimaryTab.HOME -> Routes.HOME
            PrimaryTab.CLOUD -> Routes.CLOUD
            PrimaryTab.LIBRARY -> Routes.LIBRARY
        }
        navController.navigate(route) {
            popUpTo(Routes.HOME) { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }

    Scaffold(
        containerColor = AetrixColors.Background,
        snackbarHost = { SnackbarHost(snackbarHostState) }
    ) { innerPadding ->
        Box(modifier = Modifier.fillMaxSize().padding(innerPadding)) {
            NavHost(
                navController = navController,
                startDestination = Routes.SPLASH,
                enterTransition = { fadeIn(animationSpec = tween(180)) },
                exitTransition = { fadeOut(animationSpec = tween(150)) }
            ) {
                composable(Routes.SPLASH) {
                    SplashScreen {
                        navController.navigate(Routes.HOME) {
                            popUpTo(Routes.SPLASH) { inclusive = true }
                        }
                    }
                }

                composable(Routes.LOGIN) {
                    LoginScreen(
                        authState = authState,
                        onGoogleSignInSuccess = { email, name, photo ->
                            viewModel.signInWithGoogleSuccess(email, name, photo)
                            navController.navigate(Routes.HOME) {
                                popUpTo(Routes.LOGIN) { inclusive = true }
                            }
                        },
                        onGuestContinue = {
                            viewModel.signInAsGuest()
                            navController.navigate(Routes.HOME) {
                                popUpTo(Routes.LOGIN) { inclusive = true }
                            }
                        },
                        onAuthLoading = viewModel::setAuthLoading,
                        onAuthError = viewModel::setAuthError
                    )
                }

                composable(Routes.HOME) {
                    HomeChatScreen(
                        chatState = chatState,
                        session = authState.session,
                        onInputChange = viewModel::updateChatInput,
                        onSendMessage = { viewModel.sendChatMessage() },
                        onEditAndResend = viewModel::editAndResendMessage,
                        onSelectFeature = viewModel::selectFeatureChip,
                        onNewChat = viewModel::startNewChat,
                        onSelectConversation = viewModel::selectConversation,
                        onRenameConversation = viewModel::renameConversation,
                        onDeleteConversation = viewModel::deleteConversation,
                        onSelectTab = navigatePrimaryTab,
                        onOpenTools = { navController.navigate(Routes.FEATURES) },
                        onOpenProjects = { navController.navigate(Routes.PROJECTS) },
                        onOpenProfile = { navController.navigate(Routes.PROFILE) },
                        onOpenSettings = { navController.navigate(Routes.SETTINGS) },
                        onOpenApiHubAdmin = { navController.navigate(Routes.API_HUB) },
                        onOpenLogin = { navController.navigate(Routes.LOGIN) },
                        onToast = viewModel::showToast
                    )
                }

                composable(Routes.CLOUD) {
                    CloudScreen(
                        cloudState = cloudState,
                        onSelectTab = navigatePrimaryTab,
                        onSaveAssistant = viewModel::saveAssistant,
                        onDeleteAssistant = viewModel::deleteAssistant,
                        onOpenChat = viewModel::openAssistantChat,
                        onCloseChat = viewModel::closeAssistantChat,
                        onResetChat = viewModel::resetAssistantChat,
                        onSendChat = viewModel::sendAssistantMessage
                    )
                }

                composable(Routes.LIBRARY) {
                    LibraryScreen(onSelectTab = navigatePrimaryTab)
                }

                composable(Routes.FEATURES) {
                    FeaturesHubScreen(
                        userName = authState.session.name,
                        history = toolsState.history,
                        onBack = { navController.popBackStack() },
                        onOpenTool = { toolId, sessionId ->
                            if (toolId == "chat") {
                                navigatePrimaryTab(PrimaryTab.HOME)
                            } else {
                                if (sessionId != null) viewModel.openTool(toolId, sessionId)
                                else viewModel.startFreshToolSession(toolId)
                                navController.navigate(Routes.tool(toolId))
                            }
                        },
                        onRenameSession = viewModel::renameToolSession,
                        onDeleteSession = viewModel::deleteToolSession
                    )
                }

                composable(
                    route = Routes.TOOL,
                    arguments = listOf(navArgument("toolId") { type = NavType.StringType })
                ) { entry ->
                    val toolId = entry.arguments?.getString("toolId") ?: "translate"
                    ToolWorkspaceScreen(
                        toolId = toolId,
                        toolsState = toolsState,
                        onBack = { navController.popBackStack() },
                        onNewSession = { viewModel.startFreshToolSession(toolId) },
                        onSendPrompt = { prompt -> viewModel.sendToolMessage(toolId, prompt) },
                        onSummarizePdf = viewModel::summarizePdfDocument
                    )
                }

                composable(Routes.PROJECTS) {
                    ProjectsScreen(
                        projects = projects,
                        onBack = { navController.popBackStack() },
                        onCreateProject = viewModel::createProject,
                        onToggleStar = viewModel::toggleProjectStar,
                        onDeleteProject = viewModel::deleteProject
                    )
                }

                composable(Routes.PROFILE) {
                    ProfileScreen(
                        session = authState.session,
                        conversationCount = chatState.conversations.size,
                        onBack = { navController.popBackStack() },
                        onOpenSettings = { navController.navigate(Routes.SETTINGS) },
                        onUpdateProfile = viewModel::updateProfile,
                        onLogout = {
                            viewModel.logout()
                            navController.navigate(Routes.LOGIN) {
                                popUpTo(Routes.HOME) { inclusive = true }
                            }
                        }
                    )
                }

                composable(Routes.SETTINGS) {
                    SettingsScreen(
                        settings = settings,
                        onBack = { navController.popBackStack() },
                        onUpdateSettings = viewModel::updateSettings,
                        onClearHistory = viewModel::clearAllConversations,
                        onTestConnection = viewModel::checkServerHealth,
                        onExportSummary = viewModel::exportWorkspaceSummary,
                        onLogout = {
                            viewModel.logout()
                            navController.navigate(Routes.LOGIN) {
                                popUpTo(Routes.HOME) { inclusive = true }
                            }
                        },
                        onToast = viewModel::showToast
                    )
                }

                composable(Routes.API_HUB) {
                    AdminApiHubScreen(
                        isAdmin = authState.session.isAdmin,
                        onBack = { navController.popBackStack() },
                        onTestHealth = viewModel::checkServerHealth
                    )
                }
            }
        }
    }
}
