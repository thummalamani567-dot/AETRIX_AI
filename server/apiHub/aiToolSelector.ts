import { getConfig, loadApis } from "./registryStore.js";
import { executeApiRequest } from "./gateway.js";
import type { ApiEntry } from "./types.js";

export interface ChatToolResolution {
  usedApi?: {
    id: string;
    name: string;
    category: string;
    latencyMs: number;
    cacheHit: boolean;
  };
  systemContext?: string;
  unavailableNote?: string;
}

const CITY_COORDS: Record<string, { name: string; lat: number; lon: number }> = {
  hyderabad: { name: "Hyderabad", lat: 17.385, lon: 78.4867 },
  bengaluru: { name: "Bengaluru", lat: 12.9716, lon: 77.5946 },
  bangalore: { name: "Bengaluru", lat: 12.9716, lon: 77.5946 },
  mumbai: { name: "Mumbai", lat: 19.076, lon: 72.8777 },
  delhi: { name: "New Delhi", lat: 28.6139, lon: 77.209 },
  chennai: { name: "Chennai", lat: 13.0827, lon: 80.2707 },
  kolkata: { name: "Kolkata", lat: 22.5726, lon: 88.3639 },
  pune: { name: "Pune", lat: 18.5204, lon: 73.8567 },
  vijayawada: { name: "Vijayawada", lat: 16.5062, lon: 80.648 },
  visakhapatnam: { name: "Visakhapatnam", lat: 17.6868, lon: 83.2185 },
  london: { name: "London", lat: 51.5072, lon: -0.1276 },
  "new york": { name: "New York", lat: 40.7128, lon: -74.006 },
  tokyo: { name: "Tokyo", lat: 35.6762, lon: 139.6503 },
  dubai: { name: "Dubai", lat: 25.2048, lon: 55.2708 },
  paris: { name: "Paris", lat: 48.8566, lon: 2.3522 },
  singapore: { name: "Singapore", lat: 1.3521, lon: 103.8198 },
};

function findApiByMatcher(apis: ApiEntry[], matcher: RegExp): ApiEntry | undefined {
  return apis.find((a) => matcher.test(a.name));
}

function extractCity(text: string): { name: string; lat: number; lon: number } | null {
  const lower = text.toLowerCase();
  for (const key of Object.keys(CITY_COORDS)) {
    if (lower.includes(key)) {
      return CITY_COORDS[key];
    }
  }
  return null;
}

function extractWeatherQueryCity(text: string): string | null {
  const match = text.match(/\b(?:in|at|for)\s+([A-Za-z][A-Za-z\s]{1,28})\??$/i);
  if (match && match[1]) {
    return match[1].trim();
  }
  return null;
}

function extractCurrencyRequest(text: string): { amount: number; from: string; to: string } | null {
  const upper = text.toUpperCase();
  const match = upper.match(
    /(\d+(?:\.\d+)?)\s*(USD|EUR|GBP|INR|JPY|AUD|CAD|SGD|AED|CHF|CNY)\s+(?:TO|IN|INTO)\s+(USD|EUR|GBP|INR|JPY|AUD|CAD|SGD|AED|CHF|CNY)/
  );
  if (match) {
    return {
      amount: Math.max(0.01, Math.min(1_000_000_000, Number(match[1]) || 1)),
      from: match[2],
      to: match[3],
    };
  }
  const rateMatch = upper.match(
    /(USD|EUR|GBP|INR|JPY|AUD|CAD|SGD|AED|CHF|CNY)\s+(?:TO|VS|IN)\s+(USD|EUR|GBP|INR|JPY|AUD|CAD|SGD|AED|CHF|CNY)/
  );
  if (rateMatch) {
    return { amount: 1, from: rateMatch[1], to: rateMatch[2] };
  }
  return null;
}

async function resolveGeocodeIfNeeded(cityName: string): Promise<{ name: string; lat: number; lon: number } | null> {
  try {
    const resp = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`,
      { signal: AbortSignal.timeout(2500) }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as any;
    const hit = data?.results?.[0];
    if (hit && typeof hit.latitude === "number" && typeof hit.longitude === "number") {
      return {
        name: [hit.name, hit.country].filter(Boolean).join(", "),
        lat: hit.latitude,
        lon: hit.longitude,
      };
    }
  } catch {
    // ignore geocode failure
  }
  return null;
}

export async function resolveChatToolContext(userText: string): Promise<ChatToolResolution> {
  const cfg = getConfig();
  if (!cfg.aiToolRoutingEnabled) return {};

  const trimmed = userText.trim();
  if (trimmed.length < 4) return {};
  const lower = trimmed.toLowerCase();

  // Skip simple greetings fast
  if (/^(hi|hello|hey|good morning|good evening|good afternoon|thanks|thank you)[!. ]*$/i.test(trimmed)) {
    return {};
  }

  const apis = loadApis();
  if (apis.length === 0) return {};

  // 1. Weather intent -> Open-Meteo
  if (/\b(weather|temperature|forecast|humidity|rain today|climate right now)\b/i.test(lower)) {
    const weatherApi = findApiByMatcher(apis, /^open-meteo$/i);
    if (!weatherApi || !weatherApi.enabled) {
      return {
        unavailableNote:
          "Live weather API (Open-Meteo) is currently disabled in the API Hub. You can enable it in API Hub to fetch live weather.",
      };
    }

    let coords = extractCity(trimmed);
    if (!coords) {
      const candidateCity = extractWeatherQueryCity(trimmed);
      if (candidateCity) {
        coords = await resolveGeocodeIfNeeded(candidateCity);
      }
    }
    if (!coords) {
      return {};
    }

    const res = await executeApiRequest({
      apiId: weatherApi.id,
      source: "chat_tool",
      params: { lat: coords.lat, lon: coords.lon },
      timeoutOverrideMs: 4200,
    });

    if (res.ok && res.data?.current) {
      const c = res.data.current;
      return {
        usedApi: {
          id: weatherApi.id,
          name: weatherApi.name,
          category: weatherApi.category,
          latencyMs: res.latencyMs,
          cacheHit: res.cacheHit,
        },
        systemContext:
          `**LIVE API DATA (${weatherApi.name} — Weather)**\n` +
          `Location: ${coords.name} (${coords.lat}, ${coords.lon})\n` +
          `Current Temperature: ${c.temperature_2m}°C\n` +
          `Relative Humidity: ${c.relative_humidity_2m}%\n` +
          `Wind Speed: ${c.wind_speed_10m} km/h\n` +
          `Time: ${c.time}\n` +
          `Instruction: Present this live weather clearly and briefly, mentioning it came from ${weatherApi.name}.`,
      };
    }

    return {
      unavailableNote: `Live weather API (${weatherApi.name}) could not be reached (${res.error || "unavailable"}).`,
    };
  }

  // 2. Currency conversion intent -> Frankfurter
  const fx = extractCurrencyRequest(trimmed);
  if (fx && /\b(convert|rate|exchange|worth|to|in|vs|how much)\b/i.test(lower)) {
    const fxApi = findApiByMatcher(apis, /^frankfurter$/i);
    if (!fxApi || !fxApi.enabled) {
      return {
        unavailableNote:
          "Live currency exchange API (Frankfurter) is currently disabled in the API Hub.",
      };
    }

    const res = await executeApiRequest({
      apiId: fxApi.id,
      source: "chat_tool",
      params: { amount: fx.amount, from: fx.from, to: fx.to },
      timeoutOverrideMs: 4200,
    });

    if (res.ok && res.data?.rates?.[fx.to] !== undefined) {
      return {
        usedApi: {
          id: fxApi.id,
          name: fxApi.name,
          category: fxApi.category,
          latencyMs: res.latencyMs,
          cacheHit: res.cacheHit,
        },
        systemContext:
          `**LIVE API DATA (${fxApi.name} — Currency Exchange)**\n` +
          `${fx.amount} ${fx.from} = ${res.data.rates[fx.to]} ${fx.to} (ECB reference date: ${res.data.date})\n` +
          `Instruction: State the live conversion accurately and cite ${fxApi.name}.`,
      };
    }

    return {
      unavailableNote: `Currency API (${fxApi.name}) is unavailable right now (${res.error || "unsupported currency pair"}).`,
    };
  }

  // 3. Dictionary definition intent -> Free Dictionary
  const dictMatch = trimmed.match(/^(?:define|meaning of|definition of|what does)\s+["']?([a-zA-Z-]+)["']?(?:\s+mean)?\??$/i);
  if (dictMatch && dictMatch[1]) {
    const word = dictMatch[1].toLowerCase();
    const dictApi = findApiByMatcher(apis, /free dictionary/i);
    if (!dictApi || !dictApi.enabled) {
      return {};
    }
    const res = await executeApiRequest({
      apiId: dictApi.id,
      source: "chat_tool",
      params: { word },
      timeoutOverrideMs: 4000,
    });
    if (res.ok && Array.isArray(res.data) && res.data[0]?.meanings?.length) {
      const first = res.data[0];
      const meaningsSummary = first.meanings
        .slice(0, 3)
        .map((m: any) => {
          const def = m.definitions?.[0]?.definition || "";
          const ex = m.definitions?.[0]?.example ? ` (Example: "${m.definitions[0].example}")` : "";
          return `- ${m.partOfSpeech}: ${def}${ex}`;
        })
        .join("\n");
      return {
        usedApi: {
          id: dictApi.id,
          name: dictApi.name,
          category: dictApi.category,
          latencyMs: res.latencyMs,
          cacheHit: res.cacheHit,
        },
        systemContext:
          `**LIVE API DATA (${dictApi.name} — Dictionary)**\n` +
          `Word: ${first.word} ${first.phonetic ? `(${first.phonetic})` : ""}\n${meaningsSummary}\n` +
          `Instruction: Use this live dictionary data and cite ${dictApi.name}.`,
      };
    }
  }

  // 4. Country info intent -> REST Countries
  const countryMatch = trimmed.match(
    /(?:capital|population|currency|languages?|info(?:rmation)?|facts?)\s+(?:of|about)\s+([A-Za-z][A-Za-z\s]{1,28})\??$/i
  );
  if (countryMatch && countryMatch[1]) {
    const countryQuery = countryMatch[1].trim();
    const countryApi = findApiByMatcher(apis, /^rest countries$/i);
    if (countryApi && countryApi.enabled) {
      const res = await executeApiRequest({
        apiId: countryApi.id,
        source: "chat_tool",
        params: { query: countryQuery },
        timeoutOverrideMs: 4000,
      });
      if (res.ok && Array.isArray(res.data) && res.data[0]?.name?.common) {
        const c = res.data[0];
        const currencies = c.currencies
          ? Object.entries(c.currencies)
              .map(([code, val]: [string, any]) => `${val?.name || code} (${code})`)
              .join(", ")
          : "N/A";
        const langs = c.languages ? Object.values(c.languages).join(", ") : "N/A";
        return {
          usedApi: {
            id: countryApi.id,
            name: countryApi.name,
            category: countryApi.category,
            latencyMs: res.latencyMs,
            cacheHit: res.cacheHit,
          },
          systemContext:
            `**LIVE API DATA (${countryApi.name} — Geography)**\n` +
            `Country: ${c.name.common}\n` +
            `Capital: ${(c.capital || []).join(", ") || "N/A"}\n` +
            `Region: ${c.region || "N/A"}\n` +
            `Population: ${c.population?.toLocaleString?.() || c.population}\n` +
            `Currencies: ${currencies}\n` +
            `Languages: ${langs}\n` +
            `Instruction: Answer clearly using this live data and mention ${countryApi.name}.`,
        };
      }
    }
  }

  // 5. Wikipedia explicit summary
  const wikiMatch = trimmed.match(/^(?:wikipedia|wiki)\s+(?:summary\s+(?:of|for)\s+|search\s+|for\s+|about\s+)?(.{2,60})$/i);
  if (wikiMatch && wikiMatch[1]) {
    const wikiApi = findApiByMatcher(apis, /^wikipedia$/i);
    if (wikiApi && wikiApi.enabled) {
      const topic = wikiMatch[1].trim().replace(/\s+/g, "_");
      const res = await executeApiRequest({
        apiId: wikiApi.id,
        source: "chat_tool",
        params: { query: topic },
        timeoutOverrideMs: 4200,
      });
      if (res.ok && res.data?.extract) {
        return {
          usedApi: {
            id: wikiApi.id,
            name: wikiApi.name,
            category: wikiApi.category,
            latencyMs: res.latencyMs,
            cacheHit: res.cacheHit,
          },
          systemContext:
            `**LIVE API DATA (${wikiApi.name} — Encyclopedia)**\n` +
            `Title: ${res.data.title}\n` +
            `Summary: ${String(res.data.extract).slice(0, 1200)}\n` +
            `Source: ${res.data.content_urls?.desktop?.page || "https://en.wikipedia.org"}\n` +
            `Instruction: Present this summary cleanly and include the source reference.`,
        };
      }
    }
  }

  // 6. Books search -> Open Library
  const bookMatch = trimmed.match(/\b(?:find|search|recommend|lookup)\s+books?\s+(?:about|on|by|called|titled)\s+(.{2,50})$/i);
  if (bookMatch && bookMatch[1]) {
    const booksApi = findApiByMatcher(apis, /^open library$/i);
    if (booksApi && booksApi.enabled) {
      const res = await executeApiRequest({
        apiId: booksApi.id,
        source: "chat_tool",
        params: { query: bookMatch[1].trim() },
        timeoutOverrideMs: 4200,
      });
      if (res.ok && Array.isArray(res.data?.docs) && res.data.docs.length > 0) {
        const list = res.data.docs
          .slice(0, 5)
          .map(
            (d: any) =>
              `- "${d.title}" by ${(d.author_name || ["Unknown"]).slice(0, 2).join(", ")} (${d.first_publish_year || "n/a"})`
          )
          .join("\n");
        return {
          usedApi: {
            id: booksApi.id,
            name: booksApi.name,
            category: booksApi.category,
            latencyMs: res.latencyMs,
            cacheHit: res.cacheHit,
          },
          systemContext:
            `**LIVE API DATA (${booksApi.name} — Books)**\n${list}\n` +
            `Instruction: Share these real book matches from ${booksApi.name}.`,
        };
      }
    }
  }

  // 7. Advice Slip
  if (/\b(?:give me|random|some)\s+(?:life\s+)?advice\b/i.test(lower)) {
    const adviceApi = findApiByMatcher(apis, /^advice slip$/i);
    if (adviceApi && adviceApi.enabled) {
      const res = await executeApiRequest({
        apiId: adviceApi.id,
        source: "chat_tool",
        bypassCache: true,
        timeoutOverrideMs: 3500,
      });
      if (res.ok && res.data?.slip?.advice) {
        return {
          usedApi: {
            id: adviceApi.id,
            name: adviceApi.name,
            category: adviceApi.category,
            latencyMs: res.latencyMs,
            cacheHit: false,
          },
          systemContext:
            `**LIVE API DATA (${adviceApi.name})**\nAdvice: "${res.data.slip.advice}"\n` +
            `Instruction: Share this advice naturally and mention it came from ${adviceApi.name}.`,
        };
      }
    }
  }

  // 8. Cat Facts
  if (/\bcat fact\b/i.test(lower)) {
    const catApi = findApiByMatcher(apis, /^cat facts$/i);
    if (catApi && catApi.enabled) {
      const res = await executeApiRequest({
        apiId: catApi.id,
        source: "chat_tool",
        bypassCache: true,
        timeoutOverrideMs: 3500,
      });
      if (res.ok && res.data?.fact) {
        return {
          usedApi: {
            id: catApi.id,
            name: catApi.name,
            category: catApi.category,
            latencyMs: res.latencyMs,
            cacheHit: false,
          },
          systemContext:
            `**LIVE API DATA (${catApi.name})**\nFact: "${res.data.fact}"\n` +
            `Instruction: Share this cat fact and note it came from ${catApi.name}.`,
        };
      }
    }
  }

  // 9. Hacker News top stories
  if (/\b(?:hacker\s*news|hn)\s+(?:top|trending|latest|stories|headlines)\b/i.test(lower)) {
    const hnApi = findApiByMatcher(apis, /^hacker\s*news$/i);
    if (hnApi && hnApi.enabled) {
      const idsRes = await executeApiRequest({
        apiId: hnApi.id,
        source: "chat_tool",
        timeoutOverrideMs: 3500,
      });
      if (idsRes.ok && Array.isArray(idsRes.data)) {
        const topIds = idsRes.data.slice(0, 5);
        const stories = await Promise.all(
          topIds.map(async (id: number) => {
            try {
              const r = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
                signal: AbortSignal.timeout(2500),
              });
              if (!r.ok) return null;
              return (await r.json()) as any;
            } catch {
              return null;
            }
          })
        );
        const lines = stories
          .filter((s) => s && s.title)
          .map((s) => `- ${s.title} (${s.score || 0} pts)${s.url ? ` — ${s.url}` : ""}`);
        if (lines.length > 0) {
          return {
            usedApi: {
              id: hnApi.id,
              name: hnApi.name,
              category: hnApi.category,
              latencyMs: idsRes.latencyMs,
              cacheHit: idsRes.cacheHit,
            },
            systemContext:
              `**LIVE API DATA (${hnApi.name} — Top Stories)**\n${lines.join("\n")}\n` +
              `Instruction: Summarize these live Hacker News top stories cleanly.`,
          };
        }
      }
    }
  }

  return {};
}
