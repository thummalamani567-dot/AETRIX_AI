package com.aetrix.ai.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CalendarToday
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.outlined.StarOutline
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aetrix.ai.data.model.ProjectItem
import com.aetrix.ai.domain.AetrixCatalog
import com.aetrix.ai.ui.components.AetrixBottomNav
import com.aetrix.ai.ui.components.AetrixCloudAvatar
import com.aetrix.ai.ui.components.PrimaryTab
import com.aetrix.ai.ui.theme.AetrixColors

@Composable
fun LibraryScreen(
    onSelectTab: (PrimaryTab) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(Color(0xFF13203A), AetrixColors.Background, AetrixColors.Background)
                )
            )
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(64.dp)
                .padding(horizontal = 18.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            AetrixCloudAvatar(size = 32.dp, floating = false)
            Text("Library", color = AetrixColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.SemiBold)
        }

        Column(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .padding(horizontal = 28.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            AetrixCloudAvatar(size = 112.dp, floating = true)
            Spacer(modifier = Modifier.height(16.dp))
            Text("Your library is empty", color = AetrixColors.TextPrimary, fontSize = 24.sp, textAlign = TextAlign.Center)
            Spacer(modifier = Modifier.height(8.dp))
            Text("Items you save will appear here.", color = AetrixColors.TextMuted, fontSize = 14.sp, textAlign = TextAlign.Center)
        }

        AetrixBottomNav(activeTab = PrimaryTab.LIBRARY, onSelectTab = onSelectTab)
    }
}

@Composable
fun ProjectsScreen(
    projects: List<ProjectItem>,
    onBack: () -> Unit,
    onCreateProject: (name: String, category: String, description: String) -> Unit,
    onToggleStar: (String) -> Unit,
    onDeleteProject: (String) -> Unit
) {
    var search by remember { mutableStateOf("") }
    var showCreateDialog by remember { mutableStateOf(false) }

    val filtered = projects.filter {
        search.isBlank() ||
            it.name.contains(search, ignoreCase = true) ||
            it.desc.contains(search, ignoreCase = true) ||
            it.category.contains(search, ignoreCase = true)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(AetrixColors.Background)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(60.dp)
                .padding(horizontal = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = AetrixColors.TextPrimary)
            }
            Text("Projects", color = AetrixColors.TextPrimary, fontWeight = FontWeight.SemiBold, fontSize = 16.sp)
            IconButton(onClick = { showCreateDialog = true }) {
                Icon(Icons.Filled.Add, contentDescription = "New Project", tint = AetrixColors.TextPrimary)
            }
        }

        Column(modifier = Modifier.padding(horizontal = 16.dp)) {
            OutlinedTextField(
                value = search,
                onValueChange = { search = it },
                placeholder = { Text("Search projects...", color = AetrixColors.TextSubtle, fontSize = 14.sp) },
                leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null, tint = AetrixColors.TextSubtle) },
                singleLine = true,
                shape = RoundedCornerShape(50),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = AetrixColors.Primary,
                    unfocusedBorderColor = AetrixColors.Border,
                    focusedContainerColor = AetrixColors.Surface,
                    unfocusedContainerColor = AetrixColors.Surface,
                    focusedTextColor = AetrixColors.TextPrimary,
                    unfocusedTextColor = AetrixColors.TextPrimary
                ),
                modifier = Modifier.fillMaxWidth()
            )
        }

        Spacer(modifier = Modifier.height(12.dp))

        if (projects.isEmpty()) {
            Column(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(horizontal = 28.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center
            ) {
                AetrixCloudAvatar(size = 86.dp, floating = true)
                Spacer(modifier = Modifier.height(14.dp))
                Text("No Projects Yet", color = AetrixColors.TextPrimary, fontSize = 20.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(6.dp))
                Text("Tap + to create your first project workspace.", color = AetrixColors.TextMuted, fontSize = 13.5.sp)
                Spacer(modifier = Modifier.height(18.dp))
                Button(
                    onClick = { showCreateDialog = true },
                    shape = RoundedCornerShape(50),
                    colors = ButtonDefaults.buttonColors(containerColor = AetrixColors.Primary)
                ) {
                    Text("New Project", fontWeight = FontWeight.SemiBold)
                }
            }
        } else {
            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                if (filtered.isEmpty()) {
                    item {
                        Text(
                            "No matching projects found.",
                            color = AetrixColors.TextMuted,
                            modifier = Modifier.fillMaxWidth().padding(24.dp),
                            textAlign = TextAlign.Center
                        )
                    }
                } else {
                    items(filtered, key = { it.id }) { proj ->
                        Surface(
                            shape = RoundedCornerShape(22.dp),
                            color = AetrixColors.Surface,
                            border = BorderStroke(1.dp, AetrixColors.Border),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(16.dp),
                                verticalAlignment = Alignment.Top
                            ) {
                                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Surface(
                                            shape = RoundedCornerShape(50),
                                            color = AetrixColors.PrimaryContainer
                                        ) {
                                            Text(
                                                proj.category.uppercase(),
                                                color = Color(0xFFAAC7FF),
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.Bold,
                                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                            )
                                        }
                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                                            Icon(Icons.Filled.CalendarToday, contentDescription = null, tint = AetrixColors.TextSubtle, modifier = Modifier.size(12.dp))
                                            Text(proj.updatedAt, color = AetrixColors.TextSubtle, fontSize = 11.sp)
                                        }
                                    }
                                    Text(proj.name, color = AetrixColors.TextPrimary, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                                    Text(proj.desc, color = AetrixColors.TextMuted, fontSize = 13.sp, lineHeight = 18.sp)
                                }
                                Row {
                                    IconButton(onClick = { onToggleStar(proj.id) }) {
                                        Icon(
                                            imageVector = if (proj.starred) Icons.Filled.Star else Icons.Outlined.StarOutline,
                                            contentDescription = "Star",
                                            tint = if (proj.starred) AetrixColors.Warning else AetrixColors.TextSubtle
                                        )
                                    }
                                    IconButton(onClick = { onDeleteProject(proj.id) }) {
                                        Icon(Icons.Filled.DeleteOutline, contentDescription = "Delete", tint = AetrixColors.Error)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showCreateDialog) {
        var name by remember { mutableStateOf("") }
        var category by remember { mutableStateOf(AetrixCatalog.PROJECT_CATEGORIES.first()) }
        var desc by remember { mutableStateOf("") }

        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            containerColor = AetrixColors.SurfaceLow,
            title = { Text("New Project", color = AetrixColors.TextPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Project Name") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        AetrixCatalog.PROJECT_CATEGORIES.forEach { cat ->
                            val selected = cat == category
                            Surface(
                                shape = RoundedCornerShape(50),
                                color = if (selected) AetrixColors.Primary else AetrixColors.Surface,
                                border = BorderStroke(1.dp, if (selected) AetrixColors.Primary else AetrixColors.Border),
                                modifier = Modifier.clickable { category = cat }
                            ) {
                                Text(cat, color = if (selected) Color.White else AetrixColors.TextMuted, fontSize = 11.5.sp, modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp))
                            }
                        }
                    }
                    OutlinedTextField(value = desc, onValueChange = { desc = it }, label = { Text("Description") }, minLines = 3, modifier = Modifier.fillMaxWidth())
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    if (name.isNotBlank()) {
                        onCreateProject(name, category, desc)
                        showCreateDialog = false
                    }
                }) {
                    Text("Create", color = AetrixColors.Primary, fontWeight = FontWeight.SemiBold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showCreateDialog = false }) {
                    Text("Cancel", color = AetrixColors.TextMuted)
                }
            }
        )
    }
}
