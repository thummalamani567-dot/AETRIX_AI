plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

android {
    namespace = "com.aetrix.ai"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.aetrix.ai"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "2.50.14"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"

        // Public backend base URL (configurable via Gradle property or in Settings).
        // Private API keys (e.g., GEMINI_API_KEY) remain strictly on the backend server.
        val apiBaseUrl = (project.findProperty("AETRIX_API_BASE_URL") as? String)
            ?: "https://ais-pre-nhomhwioj3xynihvzs3jyn-862331229565.asia-east1.run.app"
        buildConfigField("String", "AETRIX_API_BASE_URL", "\"$apiBaseUrl\"")

        // Optional Google Web Client ID for Credential Manager Google Sign-In.
        val googleWebClientId = (project.findProperty("GOOGLE_WEB_CLIENT_ID") as? String) ?: ""
        buildConfigField("String", "GOOGLE_WEB_CLIENT_ID", "\"$googleWebClientId\"")

        buildConfigField("String", "ADMIN_EMAIL", "\"manithummala567@gmail.com\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            isDebuggable = true
            applicationIdSuffix = ""
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.core.splashscreen)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)

    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons.extended)
    implementation(libs.androidx.navigation.compose)

    implementation(libs.androidx.security.crypto)
    implementation(libs.androidx.credentials)
    implementation(libs.androidx.credentials.play.services)
    implementation(libs.google.identity.googleid)

    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.okhttp)
    implementation(libs.gson)
    implementation(libs.coil.compose)

    testImplementation(libs.junit)
    androidTestImplementation(libs.androidx.junit)
    androidTestImplementation(libs.androidx.espresso.core)
    debugImplementation(libs.androidx.compose.ui.tooling)
}
