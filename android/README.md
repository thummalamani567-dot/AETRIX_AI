# Aetrix AI — Native Android App (Kotlin + Jetpack Compose)

This folder contains a complete, Android Studio-compatible native Android project mirroring the Aetrix AI web application. It connects securely to the existing backend (`/api/chat`, `/api/summarize-pdf`, `/api/health`) and Supabase Auth REST endpoints without exposing `GEMINI_API_KEY` inside the app.

## Project Structure
- `app/src/main/java/com/aetrix/ai/models/` — Auth, chat, conversation, tool, and API result models
- `app/src/main/java/com/aetrix/ai/network/` — OkHttp streaming API client + Supabase REST auth client
- `app/src/main/java/com/aetrix/ai/data/` — Encrypted session storage + local chat history store
- `app/src/main/java/com/aetrix/ai/domain/` — Dependency container + exact tool prompt builders
- `app/src/main/java/com/aetrix/ai/repository/` — Auth, Chat, and Tools repositories
- `app/src/main/java/com/aetrix/ai/presentation/theme/` — Dark black & blue Aetrix theme
- `app/src/main/java/com/aetrix/ai/presentation/components/` — Composer, markdown renderer, code copy blocks, bubbles, bottom bar
- `app/src/main/java/com/aetrix/ai/presentation/screens/` — Login, SignUp, Streaming Chat, AI Tools, 7 Tool Workspaces, History, Account & Backend Health Check
- `app/src/main/java/com/aetrix/ai/navigation/` — Compose Navigation with smooth transitions
- `app/src/main/java/com/aetrix/ai/utils/` — Error sanitization and formatting helpers

## Configure & Build Debug APK
1. Open the `/android` folder in **Android Studio** (Ladybug or newer with JDK 17).
2. Copy `local.properties.example` to `local.properties` and set:
   - `AETRIX_API_BASE_URL` (your deployed Vercel backend URL)
   - `SUPABASE_URL` and `SUPABASE_ANON_KEY` (optional, for email/password login & signup)
   - Android Studio automatically adds `sdk.dir`.
3. Let Gradle sync finish.
4. Build the debug APK:
   ```bash
   ./gradlew assembleDebug
   ```
5. Output APK path:
   ```
   app/build/outputs/apk/debug/app-debug.apk
   ```
6. Install on a connected device or emulator:
   ```bash
   adb install -r app/build/outputs/apk/debug/app-debug.apk
   ```
