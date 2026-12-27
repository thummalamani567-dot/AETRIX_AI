package com.aetrix.ai.ui.screens

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Logout
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.aetrix.ai.data.model.AppSettings
import com.aetrix.ai.data.model.UserSession
import com.aetrix.ai.domain.AetrixCatalog
import com.aetrix.ai.ui.theme.AetrixColors

@Composable
fun ProfileScreen(
    session: UserSession,
    conversationCount: Int,
    onBack: () -> Unit,
    onOpenSettings: () -> Unit,
    onUpdateProfile: (name: String, avatarUri: String?) -> Unit,
    onLogout: () -> Unit
) {
    var showEditDialog by remember { mutableStateOf(false) }
    var infoModalTitle by remember { mutableStateOf<String?>(null) }
    var infoModalBody by remember { mutableStateOf("") }

    val photoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri: Uri? ->
        if (uri != null) {
            onUpdateProfile(session.name, uri.toString())
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(AetrixColors.Background)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().height(60.dp).padding(horizontal = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = AetrixColors.TextPrimary)
            }
            Text("My Profile", color = AetrixColors.TextPrimary, fontWeight = FontWeight.SemiBold, fontSize = 16.sp)
            IconButton(onClick = onOpenSettings) {
                Icon(Icons.Filled.Settings, contentDescription = "Settings", tint = AetrixColors.TextPrimary)
            }
        }

        LazyColumn(
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item {
                Surface(
                    shape = RoundedCornerShape(26.dp),
                    color = AetrixColors.Surface,
                    border = BorderStroke(1.dp, AetrixColors.Border),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(20.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(16.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(72.dp)
                                .clip(CircleShape)
                                .background(AetrixColors.PrimaryContainer)
                                .clickable { photoPicker.launch("image/*") },
                            contentAlignment = Alignment.Center
                        ) {
                            if (session.avatarUri.isNotBlank()) {
                                AsyncImage(
                                    model = session.avatarUri,
                                    contentDescription = "Avatar",
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier.fillMaxSize()
                                )
                            } else {
                                Icon(Icons.Filled.Person, contentDescription = null, tint = Color(0xFFAAC7FF), modifier = Modifier.size(36.dp))
                            }
                            Box(
                                modifier = Modifier
                                    .align(Alignment.BottomEnd)
                                    .size(24.dp)
                                    .clip(CircleShape)
                                    .background(AetrixColors.Primary),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.Filled.CameraAlt, contentDescription = "Change photo", tint = Color.White, modifier = Modifier.size(13.dp))
                            }
                        }

                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text(session.name, color = AetrixColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                                Box(
                                    modifier = Modifier.size(16.dp).clip(CircleShape).background(AetrixColors.Primary),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(Icons.Filled.Check, contentDescription = null, tint = Color.White, modifier = Modifier.size(11.dp))
                                }
                            }
                            Text(session.email, color = AetrixColors.TextMuted, fontSize = 12.5.sp)
                            Text(
                                if (session.isGuest) "Guest Mode" else "Google Account",
                                color = AetrixColors.Primary,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                        }

                        IconButton(onClick = { showEditDialog = true }) {
                            Icon(Icons.Filled.Edit, contentDescription = "Edit profile", tint = AetrixColors.Primary)
                        }
                    }
                }
            }

            item {
                Surface(
                    shape = RoundedCornerShape(24.dp),
                    color = AetrixColors.Surface,
                    border = BorderStroke(1.dp, AetrixColors.Border),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column {
                        ProfileListRow("Edit Profile", "Update your display name and photo") { showEditDialog = true }
                        HorizontalDivider(color = AetrixColors.Border)
                        ProfileListRow("Chat History", "$conversationCount saved conversation(s) on this device") {
                            infoModalTitle = "Chat History"
                            infoModalBody = "You have $conversationCount conversation(s) stored securely on this device."
                        }
                        HorizontalDivider(color = AetrixColors.Border)
                        ProfileListRow("Account & Security", "Managed via Google Sign-In or Guest mode") {
                            infoModalTitle = "Account & Security"
                            infoModalBody = if (session.isGuest) {
                                "You are browsing as a Guest. Sign in with Google anytime to link your profile."
                            } else {
                                "Your account (${session.email}) is signed in with Google."
                            }
                        }
                        HorizontalDivider(color = AetrixColors.Border)
                        ProfileListRow("Settings", "Customize app preferences and server URL", onOpenSettings)
                    }
                }
            }

            item {
                OutlinedButton(
                    onClick = onLogout,
                    shape = RoundedCornerShape(20.dp),
                    border = BorderStroke(1.dp, AetrixColors.Error.copy(alpha = 0.6f)),
                    modifier = Modifier.fillMaxWidth().height(52.dp)
                ) {
                    Icon(Icons.Filled.Logout, contentDescription = null, tint = AetrixColors.Error, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Logout", color = AetrixColors.Error, fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }

    if (showEditDialog) {
        var nameInput by remember { mutableStateOf(session.name) }
        AlertDialog(
            onDismissRequest = { showEditDialog = false },
            containerColor = AetrixColors.SurfaceLow,
            title = { Text("Edit Profile", color = AetrixColors.TextPrimary) },
            text = {
                OutlinedTextField(
                    value = nameInput,
                    onValueChange = { nameInput = it },
                    label = { Text("Display Name") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    onUpdateProfile(nameInput, null)
                    showEditDialog = false
                }) { Text("Save", color = AetrixColors.Primary, fontWeight = FontWeight.SemiBold) }
            },
            dismissButton = {
                TextButton(onClick = { showEditDialog = false }) { Text("Cancel", color = AetrixColors.TextMuted) }
            }
        )
    }

    infoModalTitle?.let { title ->
        AlertDialog(
            onDismissRequest = { infoModalTitle = null },
            containerColor = AetrixColors.SurfaceLow,
            title = { Text(title, color = AetrixColors.TextPrimary) },
            text = { Text(infoModalBody, color = AetrixColors.TextMuted) },
            confirmButton = {
                TextButton(onClick = { infoModalTitle = null }) { Text("OK", color = AetrixColors.Primary) }
            }
        )
    }
}

@Composable
private fun ProfileListRow(title: String, subtitle: String, onClick: () -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth().clickable(onClick = onClick).padding(16.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(title, color = AetrixColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
            Text(subtitle, color = AetrixColors.TextMuted, fontSize = 12.sp)
        }
        Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = AetrixColors.TextSubtle)
    }
}

@Composable
fun SettingsScreen(
    settings: AppSettings,
    onBack: () -> Unit,
    onUpdateSettings: ((AppSettings) -> AppSettings) -> Unit,
    onClearHistory: () -> Unit,
    onTestConnection: () -> Unit,
    onExportSummary: () -> String,
    onLogout: () -> Unit,
    onToast: (String) -> Unit
) {
    var expanded by remember { mutableStateOf<String?>(null) }
    var serverUrlDraft by remember(settings.backendBaseUrl) { mutableStateOf(settings.backendBaseUrl) }

    Column(
        modifier = Modifier.fillMaxSize().background(AetrixColors.Background)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().height(60.dp).padding(horizontal = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = AetrixColors.TextPrimary)
            }
            Text("Settings", color = AetrixColors.TextPrimary, fontWeight = FontWeight.SemiBold, fontSize = 16.sp)
            Spacer(modifier = Modifier.size(48.dp))
        }

        LazyColumn(
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                ExpandableSettingsCard(
                    title = "Notifications",
                    subtitle = "Push alerts, sounds, and updates",
                    expanded = expanded == "notifications",
                    onToggle = { expanded = if (expanded == "notifications") null else "notifications" }
                ) {
                    SettingSwitchRow("Push Notifications", "Immediate real-time alerts", settings.notifications.push) { v ->
                        onUpdateSettings { it.copy(notifications = it.notifications.copy(push = v)) }
                    }
                    SettingSwitchRow("Weekly Summaries", "Email insights and recaps", settings.notifications.email) { v ->
                        onUpdateSettings { it.copy(notifications = it.notifications.copy(email = v)) }
                    }
                    SettingSwitchRow("Workspace Audio", "Subtle completion feedback", settings.notifications.sound) { v ->
                        onUpdateSettings { it.copy(notifications = it.notifications.copy(sound = v)) }
                    }
                    SettingSwitchRow("Product Updates", "Release advisories", settings.notifications.updates) { v ->
                        onUpdateSettings { it.copy(notifications = it.notifications.copy(updates = v)) }
                    }
                }
            }

            item {
                ExpandableSettingsCard(
                    title = "Language & Region",
                    subtitle = "Display language and formatting",
                    expanded = expanded == "language",
                    onToggle = { expanded = if (expanded == "language") null else "language" }
                ) {
                    AetrixCatalog.LANGUAGES.forEach { (id, label) ->
                        val selected = settings.language == id
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = if (selected) AetrixColors.PrimaryContainer else AetrixColors.Surface,
                            border = BorderStroke(1.dp, if (selected) AetrixColors.Primary else AetrixColors.Border),
                            modifier = Modifier.fillMaxWidth().clickable {
                                onUpdateSettings { it.copy(language = id) }
                                onToast("Display language set to $label.")
                            }
                        ) {
                            Text(
                                label,
                                color = if (selected) Color.White else AetrixColors.TextPrimary,
                                fontSize = 13.sp,
                                modifier = Modifier.padding(12.dp)
                            )
                        }
                    }
                }
            }

            item {
                ExpandableSettingsCard(
                    title = "Privacy & Security",
                    subtitle = "Private threading and 2FA toggle",
                    expanded = expanded == "privacy",
                    onToggle = { expanded = if (expanded == "privacy") null else "privacy" }
                ) {
                    SettingSwitchRow("Private Threading Mode", "Prefer local session isolation", settings.privacyMode) { v ->
                        onUpdateSettings { it.copy(privacyMode = v) }
                    }
                    SettingSwitchRow("Two-Factor Authentication", "Require code before sensitive edits", settings.twoFactor) { v ->
                        onUpdateSettings { it.copy(twoFactor = v) }
                    }
                }
            }

            item {
                ExpandableSettingsCard(
                    title = "AI Preferences",
                    subtitle = "Creativity slider and style",
                    expanded = expanded == "ai",
                    onToggle = { expanded = if (expanded == "ai") null else "ai" }
                ) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Response Creativity", color = AetrixColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Medium)
                        Text(
                            String.format("%.2f", settings.aiCreativity / 100f),
                            color = AetrixColors.Primary,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    Slider(
                        value = settings.aiCreativity.toFloat(),
                        onValueChange = { value -> onUpdateSettings { it.copy(aiCreativity = value.toInt()) } },
                        valueRange = 10f..100f,
                        colors = SliderDefaults.colors(thumbColor = AetrixColors.Primary, activeTrackColor = AetrixColors.Primary)
                    )
                }
            }

            item {
                ExpandableSettingsCard(
                    title = "Data & Storage",
                    subtitle = "Backend server URL, export, and clear history",
                    expanded = expanded == "data",
                    onToggle = { expanded = if (expanded == "data") null else "data" }
                ) {
                    OutlinedTextField(
                        value = serverUrlDraft,
                        onValueChange = { serverUrlDraft = it },
                        label = { Text("Backend Server URL") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = {
                                onUpdateSettings { it.copy(backendBaseUrl = serverUrlDraft.trim()) }
                                onToast("Server URL saved.")
                            },
                            shape = RoundedCornerShape(50),
                            colors = ButtonDefaults.buttonColors(containerColor = AetrixColors.Primary),
                            modifier = Modifier.weight(1f)
                        ) { Text("Save URL", fontSize = 12.5.sp) }
                        OutlinedButton(
                            onClick = onTestConnection,
                            shape = RoundedCornerShape(50),
                            modifier = Modifier.weight(1f)
                        ) { Text("Test", color = AetrixColors.TextPrimary, fontSize = 12.5.sp) }
                    }
                    OutlinedButton(
                        onClick = { onToast(onExportSummary()) },
                        shape = RoundedCornerShape(50),
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Check Saved Workspace Summary", color = AetrixColors.TextPrimary, fontSize = 12.5.sp) }
                    Button(
                        onClick = onClearHistory,
                        shape = RoundedCornerShape(50),
                        colors = ButtonDefaults.buttonColors(containerColor = AetrixColors.ErrorSurface),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Filled.DeleteOutline, contentDescription = null, tint = AetrixColors.Error, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Clear Chat History", color = AetrixColors.Error, fontSize = 12.5.sp)
                    }
                }
            }

            item {
                ExpandableSettingsCard(
                    title = "About Aetrix AI",
                    subtitle = "Leadership, release date, and version",
                    expanded = expanded == "about",
                    onToggle = { expanded = if (expanded == "about") null else "about" }
                ) {
                    AboutRow("Version", "v2.50.14")
                    AboutRow("CEO", "Thummala Mani")
                    AboutRow("Publish Date", "9 Jun 2026")
                    AboutRow("Engine", "Aetrix Core")
                    AboutRow("Support", "support@aetrix.ai")
                }
            }

            item {
                ExpandableSettingsCard(
                    title = "Terms & Conditions",
                    subtitle = "Usage guidelines and data policy",
                    expanded = expanded == "terms",
                    onToggle = { expanded = if (expanded == "terms") null else "terms" }
                ) {
                    Text(
                        "1. Acceptable Use: Aetrix AI helps with productivity, coding, and learning.\n" +
                            "2. Data Safety: Local history stays on your device unless synced via your backend.\n" +
                            "3. AI Responses: Always verify critical details independently.",
                        color = AetrixColors.TextMuted,
                        fontSize = 12.5.sp,
                        lineHeight = 18.sp
                    )
                }
            }

            item {
                OutlinedButton(
                    onClick = onLogout,
                    shape = RoundedCornerShape(50),
                    border = BorderStroke(1.dp, AetrixColors.Error.copy(alpha = 0.6f)),
                    modifier = Modifier.fillMaxWidth().height(50.dp)
                ) {
                    Icon(Icons.Filled.Logout, contentDescription = null, tint = AetrixColors.Error, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Sign Out", color = AetrixColors.Error, fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }
}

@Composable
private fun ExpandableSettingsCard(
    title: String,
    subtitle: String,
    expanded: Boolean,
    onToggle: () -> Unit,
    content: @Composable () -> Unit
) {
    Surface(
        shape = RoundedCornerShape(20.dp),
        color = AetrixColors.Surface,
        border = BorderStroke(1.dp, AetrixColors.Border),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column {
            Row(
                modifier = Modifier.fillMaxWidth().clickable(onClick = onToggle).padding(16.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(title, color = AetrixColors.TextPrimary, fontSize = 14.5.sp, fontWeight = FontWeight.SemiBold)
                    Text(subtitle, color = AetrixColors.TextMuted, fontSize = 11.5.sp)
                }
                Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = AetrixColors.TextSubtle)
            }
            if (expanded) {
                HorizontalDivider(color = AetrixColors.Border)
                Column(
                    modifier = Modifier.fillMaxWidth().background(AetrixColors.SurfaceLow).padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    content()
                }
            }
        }
    }
}

@Composable
private fun SettingSwitchRow(label: String, desc: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Column(modifier = Modifier.weight(1f)) {
            Text(label, color = AetrixColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Medium)
            Text(desc, color = AetrixColors.TextMuted, fontSize = 11.sp)
        }
        Switch(
            checked = checked,
            onCheckedChange = onChange,
            colors = SwitchDefaults.colors(checkedThumbColor = Color.White, checkedTrackColor = AetrixColors.Primary)
        )
    }
}

@Composable
private fun AboutRow(label: String, value: String) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, color = AetrixColors.TextMuted, fontSize = 12.5.sp)
        Text(value, color = AetrixColors.TextPrimary, fontSize = 12.5.sp, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
fun AdminApiHubScreen(
    isAdmin: Boolean,
    onBack: () -> Unit,
    onTestHealth: () -> Unit
) {
    Column(modifier = Modifier.fillMaxSize().background(AetrixColors.Background)) {
        Row(
            modifier = Modifier.fillMaxWidth().height(60.dp).padding(horizontal = 8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = AetrixColors.TextPrimary)
            }
            Text("API Hub (Admin)", color = AetrixColors.TextPrimary, fontWeight = FontWeight.SemiBold, fontSize = 16.sp)
        }

        Column(
            modifier = Modifier.fillMaxSize().padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Icon(
                if (isAdmin) Icons.Filled.AdminPanelSettings else Icons.Filled.Info,
                contentDescription = null,
                tint = AetrixColors.Primary,
                modifier = Modifier.size(56.dp)
            )
            Spacer(modifier = Modifier.height(14.dp))
            Text(
                if (isAdmin) "Admin API Hub Access" else "Restricted Area",
                color = AetrixColors.TextPrimary,
                fontSize = 20.sp,
                fontWeight = FontWeight.SemiBold
            )
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                if (isAdmin) {
                    "All API keys stay strictly on your backend server. Use the web admin console to manage provider entries and rotate keys."
                } else {
                    "The API Hub is only available to the verified administrator account."
                },
                color = AetrixColors.TextMuted,
                fontSize = 13.5.sp
            )
            if (isAdmin) {
                Spacer(modifier = Modifier.height(20.dp))
                Button(
                    onClick = onTestHealth,
                    shape = RoundedCornerShape(50),
                    colors = ButtonDefaults.buttonColors(containerColor = AetrixColors.Primary)
                ) { Text("Verify Backend Health") }
            }
        }
    }
}
