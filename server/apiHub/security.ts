import crypto from "crypto";
import dns from "dns/promises";
import net from "net";
import fs from "fs";
import path from "path";
import type { Request, Response, NextFunction } from "express";

// ---------------------------------------------------------------------------
// 1. Secret Encryption Manager (AES-256-GCM; secrets never returned to clients)
// ---------------------------------------------------------------------------

let derivedKeyCache: Buffer | null = null;

function getEncryptionKey(): Buffer {
  if (derivedKeyCache) return derivedKeyCache;
  const raw = process.env.API_HUB_ENCRYPTION_KEY?.trim();
  if (raw && raw.length >= 16) {
    derivedKeyCache = crypto.createHash("sha256").update(raw).digest();
  } else {
    // Ephemeral in-memory fallback when env secret is unset (never written to disk)
    derivedKeyCache = crypto.randomBytes(32);
    console.warn(
      "[API Hub] API_HUB_ENCRYPTION_KEY not set; using in-memory key for this session. Set API_HUB_ENCRYPTION_KEY in Settings -> Secrets for persistent encrypted credentials across restarts."
    );
  }
  return derivedKeyCache;
}

export function encryptSecret(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptSecret(payload: string): string | null {
  try {
    const parts = payload.split(":");
    if (parts.length !== 3) return null;
    const [ivB64, tagB64, dataB64] = parts;
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(ivB64, "base64")
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataB64, "base64")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

export function maskSecretHint(secret: string): string {
  const trimmed = secret.trim();
  if (trimmed.length <= 4) return "****";
  return `••••${trimmed.slice(-4)}`;
}

// ---------------------------------------------------------------------------
// 2. Outbound URL Validation (blocks private/loopback/metadata hosts)
// ---------------------------------------------------------------------------

function isPrivateIpv4(ip: string): boolean {
  const octets = ip.split(".").map(Number);
  if (octets.length !== 4 || octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // cloud metadata / link-local
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::1" || normalized === "::") return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // ULA
  if (normalized.startsWith("fe80")) return true; // link-local
  if (normalized.startsWith("::ffff:")) {
    return isPrivateIpv4(normalized.slice(7));
  }
  return false;
}

export async function validateOutboundUrl(rawUrl: string): Promise<{ ok: boolean; url?: URL; reason?: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: "Invalid URL format." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, reason: "Only http:// and https:// URLs are permitted." };
  }

  const host = parsed.hostname.toLowerCase().trim();
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal"
  ) {
    return { ok: false, reason: "Requests to local or internal hosts are blocked." };
  }

  const ipType = net.isIP(host);
  if (ipType === 4 && isPrivateIpv4(host)) {
    return { ok: false, reason: "Requests to private IPv4 networks are blocked." };
  }
  if (ipType === 6 && isPrivateIpv6(host)) {
    return { ok: false, reason: "Requests to private IPv6 networks are blocked." };
  }

  if (ipType === 0) {
    try {
      const addresses = await dns.lookup(host, { all: true, verbatim: true });
      for (const entry of addresses) {
        if (entry.family === 4 && isPrivateIpv4(entry.address)) {
          return { ok: false, reason: "Resolved host points to a private IPv4 network." };
        }
        if (entry.family === 6 && isPrivateIpv6(entry.address)) {
          return { ok: false, reason: "Resolved host points to a private IPv6 network." };
        }
      }
    } catch {
      // Allow DNS failures to surface cleanly as offline/unreachable during the actual fetch
    }
  }

  return { ok: true, url: parsed };
}

// ---------------------------------------------------------------------------
// 3. Sliding-Window Rate Limiter
// ---------------------------------------------------------------------------

const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(bucketKey: string, limitPerMin: number): { allowed: boolean; retryAfterSec?: number } {
  const safeLimit = Math.max(1, Math.min(limitPerMin || 60, 600));
  const now = Date.now();
  const windowStart = now - 60_000;
  const timestamps = (rateBuckets.get(bucketKey) || []).filter((t) => t > windowStart);

  if (timestamps.length >= safeLimit) {
    const oldest = timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + 60_000 - now) / 1000));
    rateBuckets.set(bucketKey, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  rateBuckets.set(bucketKey, timestamps);
  return { allowed: true };
}

// ---------------------------------------------------------------------------
// 4. Cryptographic Firebase ID Token Admin Verification (zero extra packages)
// ---------------------------------------------------------------------------

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let certCache: { certs: Record<string, string>; expiresAt: number } | null = null;
let cachedProjectId: string | null = null;

function getFirebaseProjectId(): string {
  if (cachedProjectId) return cachedProjectId;
  if (process.env.FIREBASE_PROJECT_ID) {
    cachedProjectId = process.env.FIREBASE_PROJECT_ID;
    return cachedProjectId;
  }
  try {
    const configPath = path.resolve(process.cwd(), "firebase-applet-config.json");
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf8"));
      if (typeof parsed?.projectId === "string" && parsed.projectId) {
        cachedProjectId = parsed.projectId;
        return cachedProjectId;
      }
    }
  } catch {
    // ignore read errors
  }
  return "";
}

function getAdminEmails(): Set<string> {
  const configured = (process.env.API_HUB_ADMIN_EMAIL || "manithummala567@gmail.com")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return new Set(configured);
}

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  if (certCache && Date.now() < certCache.expiresAt) {
    return certCache.certs;
  }
  const resp = await fetch(GOOGLE_CERTS_URL, { signal: AbortSignal.timeout(5000) });
  if (!resp.ok) {
    throw new Error("Could not fetch Firebase signing certificates.");
  }
  const certs = (await resp.json()) as Record<string, string>;
  const maxAgeMatch = (resp.headers.get("cache-control") || "").match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600_000;
  certCache = { certs, expiresAt: Date.now() + Math.min(ttlMs, 6 * 3600_000) };
  return certs;
}

function decodeBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(padded, "base64");
}

export interface VerifiedAdminUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

export async function verifyFirebaseIdToken(token: string): Promise<VerifiedAdminUser | null> {
  try {
    const projectId = getFirebaseProjectId();
    if (!projectId) return null;

    const segments = token.split(".");
    if (segments.length !== 3) return null;

    const [headerB64, payloadB64, sigB64] = segments;
    const header = JSON.parse(decodeBase64Url(headerB64).toString("utf8"));
    const payload = JSON.parse(decodeBase64Url(payloadB64).toString("utf8"));

    if (header?.alg !== "RS256" || typeof header?.kid !== "string") return null;

    const certs = await fetchGooglePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify("RSA-SHA256");
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const isSigValid = verifier.verify(cert, decodeBase64Url(sigB64));
    if (!isSigValid) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload?.aud !== projectId) return null;
    if (payload?.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (typeof payload?.exp !== "number" || payload.exp <= nowSec) return null;
    if (typeof payload?.iat !== "number" || payload.iat > nowSec + 60) return null;
    if (typeof payload?.sub !== "string" || !payload.sub) return null;

    return {
      uid: payload.sub,
      email: typeof payload.email === "string" ? payload.email.toLowerCase() : "",
      emailVerified: payload.email_verified === true,
    };
  } catch {
    return null;
  }
}

export async function requireApiHubAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Admin sign-in required. Please sign in with your verified admin Google account.",
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token || token.startsWith("guest-token")) {
    return res.status(401).json({
      error: "Admin sign-in required. Guest accounts cannot modify API integrations or credentials.",
    });
  }

  const user = await verifyFirebaseIdToken(token);
  if (!user) {
    return res.status(401).json({
      error: "Invalid or expired session token. Please sign in again with Google.",
    });
  }

  const admins = getAdminEmails();
  if (!user.emailVerified || !admins.has(user.email)) {
    return res.status(403).json({
      error: "Only the verified Aetrix AI administrator can perform this action.",
    });
  }

  (req as any).hubAdmin = user;
  return next();
}

export function isRequestAdminEmail(email?: string | null, emailVerified?: boolean): boolean {
  if (!email || !emailVerified) return false;
  return getAdminEmails().has(email.toLowerCase());
}
