import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  setPersistence,
  browserLocalPersistence,
  signOut,
  type User,
} from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDoc,
  setDoc,
  getDocFromServer,
  collection,
  getDocs,
  deleteDoc,
  query,
  orderBy,
  limit,
  Firestore,
} from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";
import type { ChatConversation, ChatMessage } from "./types/chat";

// Initialize Firebase App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// CRITICAL: Must pass firestoreDatabaseId explicitly.
// Force long-polling so proxied/sandboxed iframe networks do not hang WebChannel streams for 10s.
function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
const persistenceReady = setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn("Could not enforce local auth persistence:", err);
});
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export const ADMIN_EMAIL = "manithummala567@gmail.com";

export function isVerifiedAdminUser(user: User | null | undefined): boolean {
  return Boolean(
    user?.emailVerified && user?.email?.toLowerCase() === ADMIN_EMAIL
  );
}

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function isOfflineOrUnavailableError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code || "";
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    code === "unavailable" ||
    code === "deadline-exceeded" ||
    message.includes("client is offline") ||
    message.includes("could not reach cloud firestore backend") ||
    message.includes("failed to get document because the client is offline")
  );
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  if (isOfflineOrUnavailableError(error)) {
    console.warn("Firestore unavailable (operating in offline fallback):", errInfo.error);
    return;
  }
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Connection test on boot
export async function testConnection(): Promise<boolean> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return false;
  }
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    return true;
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      console.warn("Firestore connection unavailable; continuing in offline mode until backend responds.");
    }
    return false;
  }
}

// User Profile Firestore functions
export interface FirebaseUserProfile {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string;
  updatedAt: string;
}

export async function getUserProfile(userId: string): Promise<FirebaseUserProfile | null> {
  const path = `users/${userId}`;
  try {
    const userDocRef = doc(db, "users", userId);
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      return snap.data() as FirebaseUserProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function saveUserProfile(profile: FirebaseUserProfile): Promise<void> {
  const path = `users/${profile.id}`;
  try {
    const userDocRef = doc(db, "users", profile.id);
    await setDoc(userDocRef, profile, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function signInWithGoogle() {
  await persistenceReady;
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (err: any) {
    const code = err?.code || "";
    if (
      code === "auth/popup-blocked" ||
      code === "auth/operation-not-supported-in-this-environment"
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function resolveGoogleRedirectResult() {
  await persistenceReady;
  try {
    return { result: await getRedirectResult(auth), error: null as any };
  } catch (err: any) {
    console.warn("Google redirect result error:", err);
    return { result: null, error: err };
  }
}

export async function logOutFirebase() {
  return await signOut(auth);
}

// ---------------------------------------------------------------------------
// Chat Session Firestore Persistence (users/{uid}/chats/{chatId})
// ---------------------------------------------------------------------------

function sanitizeIdForFirestore(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120) || `conv_${Date.now()}`;
}

// Strip heavy inline base64 payloads so each Firestore document stays safely under 1 MB.
function sanitizeMessagesForCloud(messages: ChatMessage[]): Array<{
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  imageName?: string;
  imageNames?: string[];
  richContent?: ChatMessage["richContent"];
  isError?: boolean;
}> {
  return messages.slice(-80).map((m) => {
    const clean: {
      id: string;
      role: "user" | "assistant";
      content: string;
      timestamp: string;
      imageName?: string;
      imageNames?: string[];
      richContent?: ChatMessage["richContent"];
      isError?: boolean;
    } = {
      id: m.id,
      role: m.role,
      content: (m.content || "").slice(0, 20000),
      timestamp: m.timestamp || "",
    };
    if (m.imageName) clean.imageName = m.imageName;
    if (m.imageNames && m.imageNames.length > 0) clean.imageNames = m.imageNames;
    if (m.richContent) clean.richContent = m.richContent;
    if (m.isError) clean.isError = true;
    return clean;
  });
}

export async function listChatSessions(maxCount = 40): Promise<ChatConversation[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  if (typeof navigator !== "undefined" && !navigator.onLine) return [];
  const path = `users/${uid}/chats`;
  try {
    const q = query(
      collection(db, "users", uid, "chats"),
      orderBy("updatedAtMs", "desc"),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    const results: ChatConversation[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as Record<string, any>;
      if (!Array.isArray(data?.messages)) return;
      results.push({
        id: typeof data.id === "string" ? data.id : docSnap.id,
        title: typeof data.title === "string" ? data.title : "New Chat",
        messages: data.messages as ChatMessage[],
        updatedAt:
          typeof data.updatedAtMs === "number"
            ? data.updatedAtMs
            : Date.parse(data.updatedAt || "") || Date.now(),
      });
    });
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function saveChatSession(conv: ChatConversation): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  const safeChatId = sanitizeIdForFirestore(conv.id);
  const path = `users/${uid}/chats/${safeChatId}`;
  try {
    const nowIso = new Date(conv.updatedAt || Date.now()).toISOString();
    const docRef = doc(db, "users", uid, "chats", safeChatId);
    await setDoc(
      docRef,
      {
        id: conv.id,
        userId: uid,
        title: (conv.title || "New Chat").slice(0, 180),
        messages: sanitizeMessagesForCloud(conv.messages),
        updatedAtMs: conv.updatedAt || Date.now(),
        updatedAt: nowIso,
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteChatSession(convId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  const safeChatId = sanitizeIdForFirestore(convId);
  const path = `users/${uid}/chats/${safeChatId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "chats", safeChatId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllChatSessions(convIds: string[]): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || convIds.length === 0) return;
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  await Promise.allSettled(convIds.map((id) => deleteChatSession(id)));
}

