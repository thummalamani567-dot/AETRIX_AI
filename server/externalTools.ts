import { executeApiRequest } from "./apiHub/gateway.js";
import { loadApis } from "./apiHub/registryStore.js";

export interface RichImageItem {
  url: string;
  title: string;
  sourceUrl?: string;
}

export interface RichVideoItem {
  id: string;
  title: string;
  channel: string;
  duration?: string;
  thumbnailUrl: string;
  watchUrl: string;
}

export interface RichLocationItem {
  name: string;
  lat: number;
  lon: number;
  osmEmbedUrl: string;
  osmUrl: string;
  googleMapsUrl: string;
}

export interface RichSourceItem {
  title: string;
  url: string;
}

export interface RichContentPayload {
  images?: RichImageItem[];
  videos?: RichVideoItem[];
  locations?: RichLocationItem[];
  sources?: RichSourceItem[];
}

function isSafeHttpsUrl(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// 1. Real Image Search (Wikimedia Commons — free, no API key required)
// ---------------------------------------------------------------------------
export async function searchImages(query: string, limit = 4): Promise<RichImageItem[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];
  const safeLimit = Math.max(1, Math.min(limit, 6));

  try {
    const url =
      "https://commons.wikimedia.org/w/api.php?" +
      new URLSearchParams({
        action: "query",
        format: "json",
        generator: "search",
        gsrsearch: `${cleanQuery} filetype:bitmap`,
        gsrnamespace: "6",
        gsrlimit: String(safeLimit + 4),
        prop: "imageinfo",
        iiprop: "url|size|mime",
        iiurlwidth: "960",
      }).toString();

    const resp = await fetch(url, {
      headers: { "User-Agent": "AetrixAI/1.0 (https://aetrix.ai)" },
      signal: AbortSignal.timeout(5500),
    });

    if (!resp.ok) return [];
    const data = (await resp.json()) as any;
    const pages = Object.values(data?.query?.pages || {}) as any[];

    const results: RichImageItem[] = [];
    for (const page of pages) {
      const info = page?.imageinfo?.[0];
      if (!info) continue;
      const mime = String(info.mime || "");
      if (!mime.startsWith("image/jpeg") && !mime.startsWith("image/png") && !mime.startsWith("image/webp")) {
        continue;
      }
      const imgUrl = info.thumburl || info.url;
      if (!isSafeHttpsUrl(imgUrl)) continue;
      const cleanTitle = String(page.title || cleanQuery)
        .replace(/^File:/i, "")
        .replace(/\.[a-z0-9]+$/i, "")
        .replace(/_/g, " ")
        .trim();
      results.push({
        url: imgUrl,
        title: cleanTitle.slice(0, 90),
        sourceUrl: isSafeHttpsUrl(info.descriptionurl) ? info.descriptionurl : undefined,
      });
      if (results.length >= safeLimit) break;
    }

    return results;
  } catch (err) {
    console.warn("[ExternalTools] Image search error:", err);
    return [];
  }
}

// ---------------------------------------------------------------------------
// 2. Real Video Search (YouTube public search results, real thumbnails)
// ---------------------------------------------------------------------------
function extractVideoRenderers(node: any, out: any[], maxItems: number): void {
  if (!node || typeof node !== "object" || out.length >= maxItems) return;
  if (node.videoRenderer && node.videoRenderer.videoId) {
    out.push(node.videoRenderer);
    return;
  }
  if (Array.isArray(node)) {
    for (const item of node) {
      extractVideoRenderers(item, out, maxItems);
      if (out.length >= maxItems) break;
    }
    return;
  }
  for (const val of Object.values(node)) {
    extractVideoRenderers(val, out, maxItems);
    if (out.length >= maxItems) break;
  }
}

export async function searchVideos(query: string, limit = 4): Promise<RichVideoItem[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];
  const safeLimit = Math.max(1, Math.min(limit, 5));

  try {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(cleanQuery)}&hl=en`;
    const resp = await fetch(searchUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!resp.ok) return [];
    const html = await resp.text();
    const match = html.match(/var ytInitialData = (\{.+?\});<\/script>/s);
    if (!match || !match[1]) return [];

    const initialData = JSON.parse(match[1]);
    const renderers: any[] = [];
    extractVideoRenderers(initialData, renderers, safeLimit * 2);

    const seen = new Set<string>();
    const videos: RichVideoItem[] = [];
    for (const r of renderers) {
      const id = String(r.videoId || "");
      if (!/^[a-zA-Z0-9_-]{8,16}$/.test(id) || seen.has(id)) continue;
      seen.add(id);

      const title =
        r.title?.runs?.map((x: any) => x.text).join("") ||
        r.title?.simpleText ||
        "YouTube Video";
      const channel =
        r.ownerText?.runs?.[0]?.text ||
        r.longBylineText?.runs?.[0]?.text ||
        "YouTube";
      const duration = r.lengthText?.simpleText || undefined;

      videos.push({
        id,
        title: String(title).slice(0, 120),
        channel: String(channel).slice(0, 80),
        duration,
        thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        watchUrl: `https://www.youtube.com/watch?v=${id}`,
      });
      if (videos.length >= safeLimit) break;
    }

    return videos;
  } catch (err) {
    console.warn("[ExternalTools] Video search error:", err);
    return [];
  }
}

// ---------------------------------------------------------------------------
// 3. Real Location & Interactive Map Lookup (OpenStreetMap Nominatim)
// ---------------------------------------------------------------------------
export async function searchLocationMap(place: string): Promise<RichLocationItem[]> {
  const cleanPlace = place.trim();
  if (!cleanPlace) return [];

  try {
    const url =
      "https://nominatim.openstreetmap.org/search?" +
      new URLSearchParams({
        q: cleanPlace,
        format: "json",
        limit: "2",
      }).toString();

    const resp = await fetch(url, {
      headers: {
        "User-Agent": "AetrixAI/1.0 (https://aetrix.ai)",
        "Accept-Language": "en",
      },
      signal: AbortSignal.timeout(5500),
    });

    if (!resp.ok) return [];
    const data = (await resp.json()) as any[];
    if (!Array.isArray(data)) return [];

    return data
      .filter((item) => item?.lat && item?.lon)
      .slice(0, 2)
      .map((item) => {
        const lat = Number(item.lat);
        const lon = Number(item.lon);
        const padLon = 0.04;
        const padLat = 0.03;
        const bbox = `${(lon - padLon).toFixed(5)},${(lat - padLat).toFixed(5)},${(lon + padLon).toFixed(5)},${(lat + padLat).toFixed(5)}`;
        return {
          name: String(item.display_name || cleanPlace).slice(0, 140),
          lat,
          lon,
          osmEmbedUrl: `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat.toFixed(5)},${lon.toFixed(5)}`,
          osmUrl: `https://www.openstreetmap.org/?mlat=${lat.toFixed(5)}&mlon=${lon.toFixed(5)}#map=13/${lat.toFixed(5)}/${lon.toFixed(5)}`,
          googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(5)},${lon.toFixed(5)}`,
        };
      });
  } catch (err) {
    console.warn("[ExternalTools] Location search error:", err);
    return [];
  }
}

// ---------------------------------------------------------------------------
// 4. Live Data Helpers (routed through AETRIX API Hub Gateway when registered)
// ---------------------------------------------------------------------------
export async function fetchLiveWeather(city: string) {
  const cleanCity = city.trim();
  if (!cleanCity) return { error: "City name is required." };
  try {
    const geoResp = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=1&language=en&format=json`,
      { signal: AbortSignal.timeout(4000) }
    );
    const geo = geoResp.ok ? ((await geoResp.json()) as any) : null;
    const hit = geo?.results?.[0];
    if (!hit) {
      return { error: `Could not find coordinates for "${cleanCity}".` };
    }

    const apis = loadApis();
    const weatherApi = apis.find((a) => /^open-meteo$/i.test(a.name) && a.enabled);
    if (weatherApi) {
      const gw = await executeApiRequest({
        apiId: weatherApi.id,
        source: "chat_tool",
        params: { lat: hit.latitude, lon: hit.longitude },
        timeoutOverrideMs: 4500,
      });
      if (gw.ok && gw.data?.current) {
        return {
          location: [hit.name, hit.admin1, hit.country].filter(Boolean).join(", "),
          temperature_c: gw.data.current.temperature_2m,
          humidity_percent: gw.data.current.relative_humidity_2m,
          wind_speed_kmh: gw.data.current.wind_speed_10m,
          weather_code: gw.data.current.weather_code,
          observed_at: gw.data.current.time,
        };
      }
    }

    const directResp = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${hit.latitude}&longitude=${hit.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!directResp.ok) return { error: "Weather service is temporarily unavailable." };
    const w = (await directResp.json()) as any;
    return {
      location: [hit.name, hit.admin1, hit.country].filter(Boolean).join(", "),
      temperature_c: w?.current?.temperature_2m,
      humidity_percent: w?.current?.relative_humidity_2m,
      wind_speed_kmh: w?.current?.wind_speed_10m,
      observed_at: w?.current?.time,
    };
  } catch (err: any) {
    return { error: err?.message || "Failed to fetch live weather." };
  }
}

export async function fetchCurrencyConversion(amount: number, from: string, to: string) {
  const amt = Number.isFinite(amount) && amount > 0 ? amount : 1;
  const src = from.trim().toUpperCase();
  const dst = to.trim().toUpperCase();
  try {
    const apis = loadApis();
    const fxApi = apis.find((a) => /^frankfurter$/i.test(a.name) && a.enabled);
    if (fxApi) {
      const gw = await executeApiRequest({
        apiId: fxApi.id,
        source: "chat_tool",
        params: { amount: amt, from: src, to: dst },
        timeoutOverrideMs: 4500,
      });
      if (gw.ok && gw.data?.rates?.[dst] !== undefined) {
        return {
          amount: amt,
          from: src,
          to: dst,
          converted: gw.data.rates[dst],
          rate_date: gw.data.date,
        };
      }
    }
    const resp = await fetch(
      `https://api.frankfurter.app/latest?amount=${encodeURIComponent(String(amt))}&from=${encodeURIComponent(src)}&to=${encodeURIComponent(dst)}`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!resp.ok) return { error: `Currency conversion failed for ${src} to ${dst}.` };
    const data = (await resp.json()) as any;
    return {
      amount: amt,
      from: src,
      to: dst,
      converted: data?.rates?.[dst],
      rate_date: data?.date,
    };
  } catch (err: any) {
    return { error: err?.message || "Currency API unavailable." };
  }
}

export async function fetchCountryInfo(country: string) {
  const q = country.trim();
  if (!q) return { error: "Country name is required." };
  try {
    const resp = await fetch(
      `https://restcountries.com/v3.1/name/${encodeURIComponent(q)}?fields=name,capital,population,region,subregion,currencies,languages`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!resp.ok) return { error: `No country found matching "${q}".` };
    const arr = (await resp.json()) as any[];
    const c = arr?.[0];
    if (!c) return { error: `No country found matching "${q}".` };
    return {
      name: c.name?.common,
      official_name: c.name?.official,
      capital: c.capital,
      region: c.region,
      subregion: c.subregion,
      population: c.population,
      currencies: c.currencies,
      languages: c.languages,
    };
  } catch (err: any) {
    return { error: err?.message || "Country API unavailable." };
  }
}

export async function fetchWordDefinition(word: string) {
  const w = word.trim().toLowerCase();
  if (!w) return { error: "Word is required." };
  try {
    const resp = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!resp.ok) return { error: `No dictionary definition found for "${w}".` };
    const arr = (await resp.json()) as any[];
    const entry = arr?.[0];
    if (!entry) return { error: `No dictionary definition found for "${w}".` };
    return {
      word: entry.word,
      phonetic: entry.phonetic,
      meanings: (entry.meanings || []).slice(0, 3).map((m: any) => ({
        partOfSpeech: m.partOfSpeech,
        definitions: (m.definitions || []).slice(0, 2).map((d: any) => ({
          definition: d.definition,
          example: d.example,
        })),
      })),
    };
  } catch (err: any) {
    return { error: err?.message || "Dictionary API unavailable." };
  }
}

export async function fetchTechNews(limit = 6) {
  try {
    const idsResp = await fetch("https://hacker-news.firebaseio.com/v0/topstories.json", {
      signal: AbortSignal.timeout(4000),
    });
    if (!idsResp.ok) return { error: "Tech news feed unavailable." };
    const ids = ((await idsResp.json()) as number[]).slice(0, Math.min(limit, 8));
    const items = await Promise.all(
      ids.map(async (id) => {
        try {
          const r = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
            signal: AbortSignal.timeout(3000),
          });
          if (!r.ok) return null;
          const d = (await r.json()) as any;
          return d && d.title ? { title: d.title, score: d.score, url: d.url } : null;
        } catch {
          return null;
        }
      })
    );
    const stories = items.filter(Boolean) as Array<{ title: string; score: number; url?: string }>;
    return { stories };
  } catch (err: any) {
    return { error: err?.message || "Tech news feed unavailable." };
  }
}

// ---------------------------------------------------------------------------
// 5. Fast Public Web & Reference Source Search (Wikipedia + DuckDuckGo Instant)
// ---------------------------------------------------------------------------
export interface WebSourceResult {
  title: string;
  url: string;
  snippet: string;
}

export async function searchWebSources(
  query: string,
  limit = 4
): Promise<WebSourceResult[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];
  const safeLimit = Math.max(1, Math.min(limit, 6));

  const stripHtml = (raw: string) =>
    String(raw || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, "&")
      .replace(/&#039;/g, "'")
      .replace(/\s+/g, " ")
      .trim();

  const wikiTask = (async (): Promise<WebSourceResult[]> => {
    try {
      const url =
        "https://en.wikipedia.org/w/api.php?" +
        new URLSearchParams({
          action: "query",
          list: "search",
          srsearch: cleanQuery,
          srlimit: String(safeLimit),
          format: "json",
        }).toString();
      const resp = await fetch(url, {
        headers: { "User-Agent": "AetrixAI/1.0 (https://aetrix.ai)" },
        signal: AbortSignal.timeout(3000),
      });
      if (!resp.ok) return [];
      const data = (await resp.json()) as any;
      const items = (data?.query?.search || []) as any[];
      return items
        .filter((x) => x?.title)
        .map((x) => ({
          title: String(x.title).slice(0, 100),
          url: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(x.title).replace(/ /g, "_"))}`,
          snippet: stripHtml(x.snippet || "").slice(0, 220),
        }));
    } catch {
      return [];
    }
  })();

  const ddgTask = (async (): Promise<WebSourceResult[]> => {
    try {
      const url =
        "https://api.duckduckgo.com/?" +
        new URLSearchParams({
          q: cleanQuery,
          format: "json",
          no_html: "1",
          skip_disambig: "1",
        }).toString();
      const resp = await fetch(url, {
        headers: { "User-Agent": "AetrixAI/1.0" },
        signal: AbortSignal.timeout(2800),
      });
      if (!resp.ok) return [];
      const data = (await resp.json()) as any;
      const out: WebSourceResult[] = [];
      if (data?.AbstractURL && isSafeHttpsUrl(data.AbstractURL)) {
        out.push({
          title: String(data.Heading || cleanQuery).slice(0, 100),
          url: String(data.AbstractURL),
          snippet: String(data.AbstractText || "").slice(0, 220),
        });
      }
      for (const topic of (data?.RelatedTopics || []).slice(0, 4)) {
        if (topic?.FirstURL && isSafeHttpsUrl(topic.FirstURL) && topic?.Text) {
          out.push({
            title: String(topic.Text).split(" - ")[0].slice(0, 90),
            url: String(topic.FirstURL),
            snippet: String(topic.Text).slice(0, 200),
          });
        }
      }
      return out;
    } catch {
      return [];
    }
  })();

  const [wikiResults, ddgResults] = await Promise.all([wikiTask, ddgTask]);
  const seen = new Set<string>();
  const merged: WebSourceResult[] = [];
  for (const item of [...ddgResults, ...wikiResults]) {
    if (!item.url || seen.has(item.url) || !isSafeHttpsUrl(item.url)) continue;
    seen.add(item.url);
    merged.push(item);
    if (merged.length >= safeLimit) break;
  }
  return merged;
}

