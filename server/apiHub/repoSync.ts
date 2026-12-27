import {
  PUBLIC_APIS_RAW_README_URL,
  PUBLIC_APIS_REPO_URL,
  type ApiAuthType,
  type ApiCorsSupport,
  type ApiEntry,
  type ApiPricingStatus,
} from "./types.js";
import {
  buildApiId,
  getConfig,
  loadApis,
  slugifyCategory,
  updateConfig,
  upsertApisFromSync,
} from "./registryStore.js";

interface CuratedTemplate {
  nameMatch: RegExp;
  testEndpoint: string;
  executionTemplate: string;
  pricingStatus: ApiPricingStatus;
  tags: string[];
  enableByDefault: boolean;
}

// Curated executable templates for well-known open "No Auth" public APIs.
// Note: Every API still begins as status: "untested" until actually probed by the Gateway.
const CURATED_PUBLIC_TEMPLATES: CuratedTemplate[] = [
  {
    nameMatch: /^open-meteo$/i,
    testEndpoint:
      "https://api.open-meteo.com/v1/forecast?latitude=17.385&longitude=78.4867&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
    executionTemplate:
      "https://api.open-meteo.com/v1/forecast?latitude={{lat}}&longitude={{lon}}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
    pricingStatus: "free",
    tags: ["weather", "forecast", "temperature", "live-tool"],
    enableByDefault: true,
  },
  {
    nameMatch: /^frankfurter$/i,
    testEndpoint: "https://api.frankfurter.app/latest?from=USD&to=INR,EUR,GBP",
    executionTemplate:
      "https://api.frankfurter.app/latest?amount={{amount}}&from={{from}}&to={{to}}",
    pricingStatus: "free",
    tags: ["currency", "exchange", "forex", "live-tool"],
    enableByDefault: true,
  },
  {
    nameMatch: /^rest countries$/i,
    testEndpoint: "https://restcountries.com/v3.1/name/india?fields=name,capital,population,region,currencies,languages",
    executionTemplate:
      "https://restcountries.com/v3.1/name/{{query}}?fields=name,capital,population,region,currencies,languages",
    pricingStatus: "free",
    tags: ["country", "geography", "capital", "population", "live-tool"],
    enableByDefault: true,
  },
  {
    nameMatch: /free dictionary/i,
    testEndpoint: "https://api.dictionaryapi.dev/api/v2/entries/en/algorithm",
    executionTemplate: "https://api.dictionaryapi.dev/api/v2/entries/en/{{word}}",
    pricingStatus: "free",
    tags: ["dictionary", "definition", "meaning", "english", "live-tool"],
    enableByDefault: true,
  },
  {
    nameMatch: /^wikipedia$/i,
    testEndpoint: "https://en.wikipedia.org/api/rest_v1/page/summary/Artificial_intelligence",
    executionTemplate: "https://en.wikipedia.org/api/rest_v1/page/summary/{{query}}",
    pricingStatus: "free",
    tags: ["wikipedia", "knowledge", "summary", "encyclopedia", "live-tool"],
    enableByDefault: true,
  },
  {
    nameMatch: /^open library$/i,
    testEndpoint: "https://openlibrary.org/search.json?q=atomic+habits&limit=3",
    executionTemplate: "https://openlibrary.org/search.json?q={{query}}&limit=5",
    pricingStatus: "free",
    tags: ["books", "library", "reading", "author", "live-tool"],
    enableByDefault: true,
  },
  {
    nameMatch: /^hackernews$|^hacker news$/i,
    testEndpoint: "https://hacker-news.firebaseio.com/v0/topstories.json",
    executionTemplate: "https://hacker-news.firebaseio.com/v0/topstories.json",
    pricingStatus: "free",
    tags: ["tech", "news", "hacker-news", "top-stories", "live-tool"],
    enableByDefault: true,
  },
  {
    nameMatch: /^advice slip$/i,
    testEndpoint: "https://api.adviceslip.com/advice",
    executionTemplate: "https://api.adviceslip.com/advice",
    pricingStatus: "free",
    tags: ["advice", "quote", "motivation", "live-tool"],
    enableByDefault: true,
  },
  {
    nameMatch: /^cat facts$/i,
    testEndpoint: "https://catfact.ninja/fact",
    executionTemplate: "https://catfact.ninja/fact",
    pricingStatus: "free",
    tags: ["cats", "facts", "animals", "fun", "live-tool"],
    enableByDefault: true,
  },
  {
    nameMatch: /^dog facts$|^dog api$|^dog ceo$/i,
    testEndpoint: "https://dog.ceo/api/breeds/image/random",
    executionTemplate: "https://dog.ceo/api/breeds/image/random",
    pricingStatus: "free",
    tags: ["dogs", "animals", "image", "live-tool"],
    enableByDefault: true,
  },
  {
    nameMatch: /^ipify$/i,
    testEndpoint: "https://api.ipify.org?format=json",
    executionTemplate: "https://api.ipify.org?format=json",
    pricingStatus: "free",
    tags: ["ip", "network", "utility"],
    enableByDefault: true,
  },
];

function normalizeAuthType(raw: string): ApiAuthType {
  const cleaned = raw.replace(/[`*]/g, "").trim().toLowerCase();
  if (!cleaned || cleaned === "no" || cleaned === "none" || cleaned === "no auth") {
    return "No Auth";
  }
  if (cleaned.includes("apikey") || cleaned.includes("api key")) return "apiKey";
  if (cleaned.includes("oauth")) return "OAuth";
  if (cleaned.includes("mashape")) return "X-Mashape-Key";
  if (cleaned.includes("user-agent") || cleaned.includes("user agent")) return "User-Agent";
  return "Unknown";
}

function normalizeCors(raw: string): ApiCorsSupport {
  const cleaned = raw.replace(/[`*]/g, "").trim().toLowerCase();
  if (cleaned === "yes") return "Yes";
  if (cleaned === "no") return "No";
  return "Unknown";
}

function deriveBaseUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.origin;
  } catch {
    return rawUrl.trim();
  }
}

function parseMarkdownLink(cell: string): { text: string; url: string } {
  const trimmed = cell.trim();
  const match = trimmed.match(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/i);
  if (match) {
    return {
      text: match[1].trim(),
      url: match[2].trim(),
    };
  }
  const urlMatch = trimmed.match(/(https?:\/\/[^\s|]+)/i);
  return {
    text: trimmed.replace(/[`*]/g, "").trim(),
    url: urlMatch ? urlMatch[1].trim() : "",
  };
}

function generateTags(name: string, description: string, category: string): string[] {
  const stopWords = new Set([
    "the",
    "and",
    "for",
    "with",
    "from",
    "that",
    "this",
    "your",
    "api",
    "apis",
    "free",
    "data",
    "based",
    "using",
    "get",
    "all",
  ]);
  const tokens = `${category} ${name} ${description}`
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
  return Array.from(new Set(tokens)).slice(0, 8);
}

export function parsePublicApisReadme(markdown: string): ApiEntry[] {
  const lines = markdown.split(/\r?\n/);
  const cfg = getConfig();
  const now = Date.now();
  const nowIso = new Date(now).toISOString();

  let currentCategory = "";
  const entries: ApiEntry[] = [];
  const seenIds = new Set<string>();

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (line.startsWith("### ")) {
      const heading = line.slice(4).trim();
      if (heading && !heading.toLowerCase().includes("index")) {
        currentCategory = heading;
      }
      continue;
    }

    if (!currentCategory || !line.startsWith("|")) continue;
    // Skip markdown table header and separator rows
    if (/^\|\s*:?---/.test(line)) continue;
    if (/^\|\s*API\s*\|\s*Description\s*\|/i.test(line)) continue;

    const cells = line
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim());

    if (cells.length < 5) continue;

    const apiLink = parseMarkdownLink(cells[0]);
    const description = cells[1].replace(/\|/g, " ").trim();
    const authType = normalizeAuthType(cells[2]);
    const httpsSupport = cells[3].replace(/[`*]/g, "").trim().toLowerCase() === "yes";
    const corsSupport = normalizeCors(cells[4]);
    const docUrl =
      apiLink.url || (cells[5] ? parseMarkdownLink(cells[5]).url : "");

    if (!apiLink.text || !docUrl) continue;

    const categoryId = slugifyCategory(currentCategory);
    const baseUrl = deriveBaseUrl(docUrl);
    const id = buildApiId(apiLink.text, docUrl, categoryId);
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const curated =
      authType === "No Auth"
        ? CURATED_PUBLIC_TEMPLATES.find((t) => t.nameMatch.test(apiLink.text))
        : undefined;

    const baseTags = generateTags(apiLink.text, description, currentCategory);
    const tags = curated ? Array.from(new Set([...curated.tags, ...baseTags])).slice(0, 10) : baseTags;

    entries.push({
      id,
      name: apiLink.text.slice(0, 120),
      category: currentCategory.slice(0, 80),
      categoryId,
      description: description.slice(0, 400),
      baseUrl: curated ? deriveBaseUrl(curated.testEndpoint) : baseUrl,
      docUrl,
      authType,
      httpsSupport,
      corsSupport,
      pricingStatus: curated ? curated.pricingStatus : "unknown",
      // Always start untested until probed by the Gateway
      status: "untested",
      enabled: curated ? curated.enableByDefault : false,
      isVerified: false,
      sourceRepo: PUBLIC_APIS_REPO_URL,
      requestMethod: "GET",
      testEndpoint: curated?.testEndpoint,
      executionTemplate: curated?.executionTemplate,
      timeoutMs: cfg.defaultTimeoutMs,
      rateLimitPerMin: cfg.defaultRateLimitPerMin,
      cacheTtlSeconds: cfg.defaultCacheTtlSeconds,
      tags,
      updatedAt: nowIso,
      updatedAtMs: now,
    });
  }

  return entries;
}

// Curated minimal fallback list used ONLY if GitHub is unreachable on a brand-new empty DB.
// Clearly marks entries as untested until probed live.
function buildMinimalSeedEntries(): ApiEntry[] {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const cfg = getConfig();
  const seeds = [
    {
      name: "Open-Meteo",
      category: "Weather",
      desc: "Open-source weather forecast API with no API key required.",
      docUrl: "https://open-meteo.com/en/docs",
      template: CURATED_PUBLIC_TEMPLATES[0],
    },
    {
      name: "Frankfurter",
      category: "Currency Exchange",
      desc: "Free foreign exchange rates published by the European Central Bank.",
      docUrl: "https://www.frankfurter.app/docs/",
      template: CURATED_PUBLIC_TEMPLATES[1],
    },
    {
      name: "REST Countries",
      category: "Geocoding",
      desc: "Information about countries including capitals, currencies, and population.",
      docUrl: "https://restcountries.com/",
      template: CURATED_PUBLIC_TEMPLATES[2],
    },
    {
      name: "Free Dictionary",
      category: "Dictionaries",
      desc: "Definitions, phonetics, and examples for English words.",
      docUrl: "https://dictionaryapi.dev/",
      template: CURATED_PUBLIC_TEMPLATES[3],
    },
    {
      name: "Wikipedia",
      category: "Encyclopedias",
      desc: "REST summaries and encyclopedic knowledge from Wikipedia.",
      docUrl: "https://en.wikipedia.org/api/rest_v1/",
      template: CURATED_PUBLIC_TEMPLATES[4],
    },
    {
      name: "Open Library",
      category: "Books",
      desc: "Search books, authors, and publication metadata.",
      docUrl: "https://openlibrary.org/developers/api",
      template: CURATED_PUBLIC_TEMPLATES[5],
    },
    {
      name: "Hacker News",
      category: "News",
      desc: "Official read-only API for Hacker News top stories and items.",
      docUrl: "https://github.com/HackerNews/API",
      template: CURATED_PUBLIC_TEMPLATES[6],
    },
    {
      name: "Advice Slip",
      category: "Personality",
      desc: "Random helpful advice slips over simple JSON.",
      docUrl: "https://api.adviceslip.com/",
      template: CURATED_PUBLIC_TEMPLATES[7],
    },
    {
      name: "Cat Facts",
      category: "Animals",
      desc: "Daily random cat facts in JSON format.",
      docUrl: "https://catfact.ninja/",
      template: CURATED_PUBLIC_TEMPLATES[8],
    },
    {
      name: "Dog CEO",
      category: "Animals",
      desc: "Random dog breed photos from the Dog CEO database.",
      docUrl: "https://dog.ceo/dog-api/",
      template: CURATED_PUBLIC_TEMPLATES[9],
    },
  ];

  return seeds.map((s) => {
    const categoryId = slugifyCategory(s.category);
    const id = buildApiId(s.name, s.docUrl, categoryId);
    return {
      id,
      name: s.name,
      category: s.category,
      categoryId,
      description: s.desc,
      baseUrl: deriveBaseUrl(s.template.testEndpoint),
      docUrl: s.docUrl,
      authType: "No Auth",
      httpsSupport: true,
      corsSupport: "Yes",
      pricingStatus: "free",
      status: "untested",
      enabled: true,
      isVerified: false,
      sourceRepo: PUBLIC_APIS_REPO_URL,
      requestMethod: "GET",
      testEndpoint: s.template.testEndpoint,
      executionTemplate: s.template.executionTemplate,
      timeoutMs: cfg.defaultTimeoutMs,
      rateLimitPerMin: cfg.defaultRateLimitPerMin,
      cacheTtlSeconds: cfg.defaultCacheTtlSeconds,
      tags: s.template.tags,
      updatedAt: nowIso,
      updatedAtMs: now,
    };
  });
}

let syncInFlight: Promise<{
  ok: boolean;
  total: number;
  added: number;
  updated: number;
  syncedAt: string;
  error?: string;
}> | null = null;

export async function syncFromPublicApisRepo(): Promise<{
  ok: boolean;
  total: number;
  added: number;
  updated: number;
  syncedAt: string;
  error?: string;
}> {
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    const syncedAt = new Date().toISOString();
    try {
      const resp = await fetch(PUBLIC_APIS_RAW_README_URL, {
        headers: { "User-Agent": "AetrixAI-ApiHub/1.0" },
        signal: AbortSignal.timeout(15000),
      });

      if (!resp.ok) {
        throw new Error(`GitHub returned HTTP ${resp.status} while fetching public-apis README.`);
      }

      const markdown = await resp.text();
      const parsed = parsePublicApisReadme(markdown);

      if (parsed.length < 50) {
        throw new Error("Parsed fewer than 50 API entries; skipping overwrite to protect existing registry.");
      }

      // Ensure our curated executable templates are always present even if heading/name shifts upstream
      const seeds = buildMinimalSeedEntries();
      const combined = [...parsed];
      const existingNames = new Set(parsed.map((p) => p.name.toLowerCase()));
      for (const seed of seeds) {
        if (!existingNames.has(seed.name.toLowerCase())) {
          combined.push(seed);
        }
      }

      const result = upsertApisFromSync(combined);
      updateConfig({
        lastSyncedAt: syncedAt,
        lastSyncCount: result.total,
        lastSyncStatus: "success",
        lastSyncError: "",
      });

      return { ok: true, ...result, syncedAt };
    } catch (err: any) {
      const errMsg = err?.message || "Failed to reach public-apis GitHub repository.";
      console.warn("[API Hub] Repository sync failed:", errMsg);

      // If database is completely empty, load minimal curated untested entries so UI/tools still function
      if (loadApis().length === 0) {
        const seeded = upsertApisFromSync(buildMinimalSeedEntries());
        updateConfig({
          lastSyncedAt: syncedAt,
          lastSyncCount: seeded.total,
          lastSyncStatus: "error",
          lastSyncError: errMsg,
        });
        return { ok: false, ...seeded, syncedAt, error: errMsg };
      }

      updateConfig({
        lastSyncStatus: "error",
        lastSyncError: errMsg,
      });

      return {
        ok: false,
        total: loadApis().length,
        added: 0,
        updated: 0,
        syncedAt,
        error: errMsg,
      };
    } finally {
      syncInFlight = null;
    }
  })();

  return syncInFlight;
}

let syncTimer: ReturnType<typeof setInterval> | null = null;

export function reschedulePeriodicSync(): void {
  if (syncTimer) {
    clearInterval(syncTimer);
    syncTimer = null;
  }
  const cfg = getConfig();
  if (!cfg.autoSyncEnabled) return;
  const intervalMs = Math.max(1, cfg.syncIntervalHours) * 3600 * 1000;
  syncTimer = setInterval(() => {
    void syncFromPublicApisRepo();
  }, intervalMs);
  syncTimer.unref?.();
}

export function initApiHub(): void {
  reschedulePeriodicSync();
  // Trigger initial background sync if empty or older than syncIntervalHours
  const cfg = getConfig();
  const existingCount = loadApis().length;
  const lastMs = cfg.lastSyncedAt ? Date.parse(cfg.lastSyncedAt) : 0;
  const maxAgeMs = Math.max(1, cfg.syncIntervalHours) * 3600 * 1000;

  if (existingCount === 0 || !lastMs || Date.now() - lastMs > maxAgeMs) {
    void syncFromPublicApisRepo();
  }
}
