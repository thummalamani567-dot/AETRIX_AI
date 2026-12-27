import {
  fetchCountryInfo,
  fetchCurrencyConversion,
  fetchLiveWeather,
  fetchTechNews,
  fetchWordDefinition,
  searchImages,
  searchLocationMap,
  searchVideos,
  searchWebSources,
  type RichContentPayload,
  type RichSourceItem,
} from "./externalTools.js";

export const AETRIX_META_START = "<<<AETRIX_META>>>";
export const AETRIX_META_END = "<<<END_AETRIX_META>>>";

export function buildAetrixSystemInstruction(
  liveDateBlock: string,
  customSystemInstruction?: string
): string {
  return (
    `${liveDateBlock}\n\n` +
    "You are Aetrix AI — a natural, intelligent, warm, and deeply capable conversational AI assistant built for the Aetrix AI platform. Never claim to be Google Gemini or mention Gemini.\n\n" +
    "**CONVERSATIONAL STYLE (ChatGPT-like)**:\n" +
    "- Answer naturally, clearly, and like a thoughtful expert talking to a real person.\n" +
    "- Do NOT force every answer into a rigid template or repeat the same heading structure every time.\n" +
    "- Match length and depth to the question: short and direct for simple questions; thorough, structured, and easy to scan (with Markdown headings, bullets, numbered steps, tables, or fenced code blocks) when the topic benefits from it.\n" +
    "- For simple greetings like 'Hi' or 'Hello', reply warmly and briefly.\n" +
    "- Remember the full conversation history and smoothly handle follow-up questions and references like 'this', 'that', 'continue', 'simplify it', or 'translate that'.\n\n" +
    "**LANGUAGE SUPPORT**:\n" +
    "- Reply in the exact language the user writes in or asks for.\n" +
    "- Support **English** and **Telugu (తెలుగు)** fluently and naturally (including conversational Telugu, Telugu explanations, translations between Telugu and English, and Telugu writing).\n\n" +
    "**INTELLIGENT TOOL USAGE**:\n" +
    "- For normal knowledge, coding, math, brainstorming, explanations, writing, or translation: answer directly without calling external tools.\n" +
    "- Call `search_images` ONLY when the user explicitly asks for images, photos, pictures, wallpapers, or visual examples.\n" +
    "- Call `search_videos` ONLY when the user explicitly asks for videos, tutorials, YouTube clips, or video lessons.\n" +
    "- Call `search_location_map` when the user asks for a map, exact location, directions, or geographic placement of a city/landmark/place.\n" +
    "- Call live data tools (`get_live_weather`, `convert_currency`, `get_country_info`, `get_word_definition`, `get_tech_news`) when real-time or lookup data is genuinely needed.\n" +
    "- Use web search when asked about current news, recent events, latest releases, or explicit websites/sources.\n" +
    "- After calling a tool, understand the returned information and explain it naturally in your own words. NEVER display raw JSON, API field names, tool names, or technical error stacks.\n" +
    "- Do NOT include images, videos, or links in answers where the user didn't need them.\n" +
    "- When `search_images`, `search_videos`, or `search_location_map` returns items, they are displayed visually alongside your response automatically, so introduce them naturally without pasting raw image URLs or repeating raw JSON.\n\n" +
    "**AETRIX APP DETAILS** (ONLY when explicitly asked about the Aetrix app itself — never confuse the launch date with today's date):\n" +
    "- App Name: Aetrix AI\n" +
    "- CEO: Thummala Mani\n" +
    "- App Release / Launch Date (NOT today's date): 9 Jun 2026" +
    (typeof customSystemInstruction === "string" && customSystemInstruction.trim()
      ? `\n\n**ACTIVE MODE / USER PREFERENCE**:\n${customSystemInstruction.trim().slice(0, 2000)}`
      : "")
  );
}

export const AETRIX_ASSISTANT_TOOLS: any[] = [
  {
    type: "function",
    name: "search_web_sources",
    description:
      "Search public web references and encyclopedia articles to return verified clickable source links and concise summaries. Use when the user asks for websites, sources, links, citations, or factual references.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Search query in English, e.g. 'React documentation' or 'ISRO Chandrayaan-3'.",
        },
        limit: {
          type: "number",
          description: "Number of sources to return (default 4, max 6).",
        },
      },
      required: ["query"],
    },
  },
  {
    type: "function",
    name: "search_images",
    description:
      "Search real public photos/images to display inline. Use ONLY when the user asks for images, photos, pictures, or visual examples.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Short descriptive image search query in English, e.g. 'Charminar Hyderabad sunset'.",
        },
        limit: {
          type: "number",
          description: "Number of images to return (default 4, max 6).",
        },
      },
      required: ["query"],
    },
  },
  {
    type: "function",
    name: "search_videos",
    description:
      "Search real YouTube videos with thumbnails and clickable links. Use ONLY when the user asks for videos, tutorials, clips, or lectures.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Video search query, e.g. 'Python beginners tutorial in Telugu'.",
        },
        limit: {
          type: "number",
          description: "Number of videos to return (default 3, max 4).",
        },
      },
      required: ["query"],
    },
  },
  {
    type: "function",
    name: "search_location_map",
    description:
      "Look up a real geographic location and return map coordinates with interactive OpenStreetMap and Google Maps links. Use when the user asks for a map, location, or where a place is located.",
    parameters: {
      type: "object",
      properties: {
        place: {
          type: "string",
          description: "City, landmark, address, or region name, e.g. 'Taj Mahal Agra' or 'Hitech City Hyderabad'.",
        },
      },
      required: ["place"],
    },
  },
  {
    type: "function",
    name: "get_live_weather",
    description: "Get live current weather conditions (temperature, humidity, wind) for any city.",
    parameters: {
      type: "object",
      properties: {
        city: {
          type: "string",
          description: "City name, e.g. 'Hyderabad', 'Vijayawada', 'London'.",
        },
      },
      required: ["city"],
    },
  },
  {
    type: "function",
    name: "convert_currency",
    description: "Convert currency using live exchange rates.",
    parameters: {
      type: "object",
      properties: {
        amount: { type: "number", description: "Amount to convert (e.g. 100)." },
        from: { type: "string", description: "3-letter source currency code (e.g. USD)." },
        to: { type: "string", description: "3-letter target currency code (e.g. INR)." },
      },
      required: ["amount", "from", "to"],
    },
  },
  {
    type: "function",
    name: "get_country_info",
    description: "Get factual country details (capital, population, region, currencies, languages).",
    parameters: {
      type: "object",
      properties: {
        country: { type: "string", description: "Country name, e.g. 'India' or 'Japan'." },
      },
      required: ["country"],
    },
  },
  {
    type: "function",
    name: "get_word_definition",
    description: "Look up an English dictionary definition, phonetic spelling, and example sentence.",
    parameters: {
      type: "object",
      properties: {
        word: { type: "string", description: "Single English word to define." },
      },
      required: ["word"],
    },
  },
  {
    type: "function",
    name: "get_tech_news",
    description: "Fetch the latest trending technology headlines from Hacker News.",
    parameters: {
      type: "object",
      properties: {
        limit: { type: "number", description: "Number of headlines to fetch (default 5, max 8)." },
      },
    },
  },
];

export function hasRichContent(rc?: RichContentPayload): boolean {
  if (!rc) return false;
  return Boolean(
    (rc.images && rc.images.length > 0) ||
      (rc.videos && rc.videos.length > 0) ||
      (rc.locations && rc.locations.length > 0) ||
      (rc.sources && rc.sources.length > 0)
  );
}

function mergeSources(existing: RichSourceItem[], incoming: RichSourceItem[]): RichSourceItem[] {
  const map = new Map<string, RichSourceItem>();
  for (const s of [...existing, ...incoming]) {
    if (!s?.url) continue;
    try {
      const u = new URL(s.url);
      if (u.protocol !== "https:" && u.protocol !== "http:") continue;
      if (!map.has(s.url)) {
        map.set(s.url, { url: s.url, title: s.title || u.hostname.replace(/^www\./, "") });
      }
    } catch {
      // skip invalid URLs
    }
  }
  return Array.from(map.values()).slice(0, 6);
}

export function extractCitationsFromSteps(steps: any[] | undefined): RichSourceItem[] {
  if (!Array.isArray(steps)) return [];
  const found: RichSourceItem[] = [];
  for (const step of steps) {
    if (step?.type === "model_output") {
      for (const block of step.content || []) {
        if (block?.type === "text") {
          for (const ann of block.annotations || []) {
            if (ann?.type === "url_citation" && ann?.url) {
              found.push({ url: String(ann.url), title: ann.title ? String(ann.title) : "" });
            } else if (ann?.type === "place_citation" && ann?.url) {
              found.push({ url: String(ann.url), title: ann.name ? String(ann.name) : "Location" });
            }
          }
        }
      }
    }
  }
  return mergeSources([], found);
}

async function executeFunctionCall(
  name: string,
  args: any,
  richContent: RichContentPayload
): Promise<unknown> {
  const safeArgs = args && typeof args === "object" ? args : {};

  switch (name) {
    case "search_web_sources": {
      const sources = await searchWebSources(String(safeArgs.query || ""), Number(safeArgs.limit) || 4);
      if (sources.length > 0) {
        richContent.sources = mergeSources(
          richContent.sources || [],
          sources.map((s) => ({ title: s.title, url: s.url }))
        );
      }
      return sources.length > 0
        ? { count: sources.length, sources }
        : { count: 0, note: "No matching public reference links were found." };
    }
    case "search_images": {
      const imgs = await searchImages(String(safeArgs.query || ""), Number(safeArgs.limit) || 4);
      if (imgs.length > 0) {
        richContent.images = [...(richContent.images || []), ...imgs].slice(0, 6);
      }
      return imgs.length > 0
        ? { count: imgs.length, images: imgs.map((i) => ({ title: i.title, source: i.sourceUrl })) }
        : { count: 0, note: "No matching public images were found." };
    }
    case "search_videos": {
      const vids = await searchVideos(String(safeArgs.query || ""), Number(safeArgs.limit) || 3);
      if (vids.length > 0) {
        richContent.videos = [...(richContent.videos || []), ...vids].slice(0, 4);
      }
      return vids.length > 0
        ? {
            count: vids.length,
            videos: vids.map((v) => ({
              title: v.title,
              channel: v.channel,
              duration: v.duration,
              url: v.watchUrl,
            })),
          }
        : { count: 0, note: "No matching videos were found right now." };
    }
    case "search_location_map": {
      const locs = await searchLocationMap(String(safeArgs.place || ""));
      if (locs.length > 0) {
        richContent.locations = [...(richContent.locations || []), ...locs].slice(0, 2);
      }
      return locs.length > 0
        ? { locations: locs.map((l) => ({ name: l.name, lat: l.lat, lon: l.lon, maps_url: l.googleMapsUrl })) }
        : { note: "Could not locate that place on the map." };
    }
    case "get_live_weather":
      return await fetchLiveWeather(String(safeArgs.city || ""));
    case "convert_currency":
      return await fetchCurrencyConversion(
        Number(safeArgs.amount) || 1,
        String(safeArgs.from || "USD"),
        String(safeArgs.to || "INR")
      );
    case "get_country_info":
      return await fetchCountryInfo(String(safeArgs.country || ""));
    case "get_word_definition":
      return await fetchWordDefinition(String(safeArgs.word || ""));
    case "get_tech_news":
      return await fetchTechNews(Number(safeArgs.limit) || 5);
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

// Track models temporarily returning 429/503 so we don't stall on them repeatedly
const modelCooldownUntil = new Map<string, number>();

function isModelCoolingDown(model: string): boolean {
  const until = modelCooldownUntil.get(model);
  if (!until) return false;
  if (Date.now() > until) {
    modelCooldownUntil.delete(model);
    return false;
  }
  return true;
}

function recordModelError(model: string, err: any): boolean {
  const msg = String(err?.message || "").toLowerCase();
  const status = err?.status;
  const isRateOrOverload =
    status === 429 ||
    status === 503 ||
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("quota") ||
    msg.includes("unavailable") ||
    msg.includes("503");

  if (isRateOrOverload) {
    modelCooldownUntil.set(model, Date.now() + 60_000);
    return true;
  }

  // Fatal auth / invalid key / bad request errors should not burn extra retries
  const isFatal =
    status === 401 ||
    status === 403 ||
    msg.includes("api_key_invalid") ||
    msg.includes("permission_denied") ||
    msg.includes("api key not valid");

  return !isFatal;
}

function getOrderedActiveModels(modelOrder: string[]): string[] {
  const active = modelOrder.filter((m) => !isModelCoolingDown(m));
  return active.length > 0 ? active : modelOrder;
}

function isSimpleConversation(text: string): boolean {
  const t = text.trim();
  if (!t || t.length < 4) return true;
  return /^(hi|hello|hey|good morning|good evening|good afternoon|namaste|నమస్కారం|హాయ్|హలో|thanks|thank you|bye|ok|okay|how are you|who are you|what is your name)[!.? ]*$/i.test(
    t
  );
}

/**
 * Select only the minimal subset of tool declarations matching the user's intent.
 * Cuts prompt token overhead by ~70-85% and speeds up both normal and tool-backed replies.
 */
function selectToolsForQuery(userText: string): any[] {
  if (!userText || isSimpleConversation(userText)) return [];
  const selected = new Set<string>();

  if (/\b(image|images|photo|photos|pic|pics|picture|pictures|wallpaper|wallpapers|gallery)\b|చిత్ర|ఫోటో/i.test(userText)) {
    selected.add("search_images");
  }
  if (/\b(video|videos|youtube|tutorial|tutorials|watch|clip|clips|lecture)\b|వీడియో/i.test(userText)) {
    selected.add("search_videos");
  }
  if (/\b(map|maps|location|located|where is|directions|coordinates)\b|మ్యాప్|స్థలం/i.test(userText)) {
    selected.add("search_location_map");
  }
  if (/\b(weather|temperature|forecast|rain|humidity|climate)\b|వాతావరణం|వర్షం|ఉష్ణోగ్రత/i.test(userText)) {
    selected.add("get_live_weather");
  }
  if (/\b(convert|currency|exchange rate|usd|inr|eur|gbp|jpy|rupee|rupees|dollar|dollars|euro)\b|కరెన్సీ|రూపాయి|డాలర్/i.test(userText)) {
    selected.add("convert_currency");
  }
  if (/\b(country|capital|population|languages)\b|రాజధాని|జనాభా/i.test(userText)) {
    selected.add("get_country_info");
  }
  if (/\b(define|definition|meaning of|dictionary|synonym)\b|అర్థం|డిక్షనరీ/i.test(userText)) {
    selected.add("get_word_definition");
  }
  if (/\b(news|headlines|trending|tech news|hacker news)\b|వార్తలు/i.test(userText)) {
    selected.add("get_tech_news");
  }
  if (/\b(source|sources|website|websites|official site|link|links|url|urls|reference|references|citation|citations|wikipedia|search|look up|find me)\b|వెబ్‌సైట్|లింక్|వెతక/i.test(userText)) {
    selected.add("search_web_sources");
  }

  if (selected.size === 0) return [];
  return AETRIX_ASSISTANT_TOOLS.filter((tool) => selected.has(tool.name));
}

interface StreamedTurnResult {
  text: string;
  steps: any[];
  functionCalls: Array<{ id?: string; name: string; arguments: Record<string, any> }>;
  sources: RichSourceItem[];
}

/**
 * Streams a single Interactions API call while accurately reconstructing `thought`
 * (including signature) and `function_call` steps emitted via SSE events, since
 * `interaction.completed` omits steps during streamed tool calls.
 */
async function consumeInteractionStream(
  eventStream: AsyncIterable<any>,
  onText?: (delta: string) => void
): Promise<StreamedTurnResult> {
  const stepMap = new Map<number, any>();
  const argBuffers = new Map<number, string>();
  let completedSteps: any[] = [];
  let text = "";

  for await (const event of eventStream) {
    const et = event?.event_type;
    if (et === "step.start" && typeof event.index === "number" && event.step) {
      stepMap.set(event.index, { ...event.step });
      if (event.step.type === "function_call") {
        argBuffers.set(event.index, "");
      }
    } else if (et === "step.delta") {
      const delta = event?.delta;
      if (delta?.type === "text" && delta.text) {
        text += delta.text;
        onText?.(delta.text);
      } else if (delta?.type === "thought_signature" && typeof event.index === "number") {
        const s = stepMap.get(event.index) || { type: "thought" };
        s.signature = delta.signature;
        stepMap.set(event.index, s);
      } else if (delta?.type === "arguments_delta" && typeof event.index === "number") {
        argBuffers.set(event.index, (argBuffers.get(event.index) || "") + String(delta.arguments || ""));
      }
    } else if (et === "interaction.completed") {
      if (Array.isArray(event?.interaction?.steps) && event.interaction.steps.length > 0) {
        completedSteps = event.interaction.steps;
      }
    }
  }

  // Prefer completed steps if present, otherwise use reconstructed SSE steps
  const steps: any[] =
    completedSteps.length > 0
      ? completedSteps
      : Array.from(stepMap.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([idx, step]) => {
            if (step.type === "function_call") {
              const rawArgs = argBuffers.get(idx);
              if (rawArgs && rawArgs.trim()) {
                try {
                  step.arguments = JSON.parse(rawArgs);
                } catch {
                  step.arguments = step.arguments || {};
                }
              } else {
                step.arguments = step.arguments || {};
              }
            }
            return step;
          })
          .filter((s) => s.type === "thought" || s.type === "function_call");

  const functionCalls = steps.filter(
    (s: any) => s?.type === "function_call" && s?.name
  ) as Array<{ id?: string; name: string; arguments: Record<string, any> }>;

  const sources = extractCitationsFromSteps(completedSteps);
  return { text, steps, functionCalls, sources };
}

export async function runConversationalGemini(options: {
  ai: any;
  inputSteps: any[];
  singleTurnInput: any;
  systemInstruction: string;
  latestUserText: string;
  modelOrder: string[];
  stream: boolean;
  onFirstChunk: () => void;
  onTextChunk: (chunk: string) => void;
}): Promise<{ text: string; richContent?: RichContentPayload; streamed: boolean }> {
  const {
    ai,
    inputSteps,
    singleTurnInput,
    systemInstruction,
    latestUserText,
    modelOrder,
    stream,
    onFirstChunk,
    onTextChunk,
  } = options;

  const richContent: RichContentPayload = {};
  const activeTools = selectToolsForQuery(latestUserText);
  const modelsToTry = getOrderedActiveModels(modelOrder);

  let streamedAny = false;
  let accumulatedText = "";

  const emitText = (chunk: string) => {
    if (!chunk) return;
    if (!streamedAny) {
      streamedAny = true;
      onFirstChunk();
    }
    accumulatedText += chunk;
    onTextChunk(chunk);
  };

  for (const currentModel of modelsToTry) {
    const thinkingLevel = currentModel === "gemini-3.5-flash-lite" ? "minimal" : "low";
    try {
      const requestPayload: any = {
        model: currentModel,
        input: singleTurnInput,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: thinkingLevel },
        store: false,
      };
      if (activeTools.length > 0) {
        requestPayload.tools = activeTools;
      }

      if (stream) {
        // Stream Turn 1 directly so non-tool answers start appearing in ~270–750ms
        const turn1Stream = await ai.interactions.create({
          ...requestPayload,
          stream: true,
        });

        const turn1 = await consumeInteractionStream(turn1Stream, emitText);
        if (turn1.sources.length > 0) {
          richContent.sources = mergeSources(richContent.sources || [], turn1.sources);
        }

        // No tool call — answer already streamed word-by-word!
        if (turn1.functionCalls.length === 0) {
          if (accumulatedText.trim()) {
            return {
              text: accumulatedText,
              richContent: hasRichContent(richContent) ? richContent : undefined,
              streamed: streamedAny,
            };
          }
          continue;
        }

        // Execute all requested external tools in parallel
        const resultSteps = await Promise.all(
          turn1.functionCalls.map(async (call) => {
            const output = await executeFunctionCall(call.name, call.arguments, richContent);
            return {
              type: "function_result" as const,
              call_id: call.id,
              name: call.name,
              result: JSON.stringify(output),
            };
          })
        );

        const continuationInput = [
          ...inputSteps,
          ...turn1.steps,
          ...resultSteps,
        ];

        const turn2Stream = await ai.interactions.create({
          model: currentModel,
          input: continuationInput,
          system_instruction: systemInstruction,
          tools: activeTools,
          generation_config: { thinking_level: thinkingLevel },
          stream: true,
          store: false,
        });

        const turn2 = await consumeInteractionStream(turn2Stream, emitText);
        if (turn2.sources.length > 0) {
          richContent.sources = mergeSources(richContent.sources || [], turn2.sources);
        }

        if (accumulatedText.trim()) {
          return {
            text: accumulatedText,
            richContent: hasRichContent(richContent) ? richContent : undefined,
            streamed: streamedAny,
          };
        }
      } else {
        // Non-streaming JSON mode (used by AetrixToolPages & direct API callers)
        const turn1 = await ai.interactions.create(requestPayload);
        const turn1Sources = extractCitationsFromSteps(turn1?.steps);
        if (turn1Sources.length > 0) {
          richContent.sources = mergeSources(richContent.sources || [], turn1Sources);
        }

        const functionCalls = (turn1?.steps ?? []).filter(
          (step: any) => step?.type === "function_call" && step?.name
        );

        if (functionCalls.length === 0) {
          const directText = String(turn1?.output_text || "");
          if (directText.trim()) {
            return {
              text: directText,
              richContent: hasRichContent(richContent) ? richContent : undefined,
              streamed: false,
            };
          }
          continue;
        }

        const resultSteps = await Promise.all(
          functionCalls.map(async (call: any) => {
            const output = await executeFunctionCall(call.name, call.arguments, richContent);
            return {
              type: "function_result" as const,
              call_id: call.id,
              name: call.name,
              result: JSON.stringify(output),
            };
          })
        );

        const turn2 = await ai.interactions.create({
          model: currentModel,
          input: [...inputSteps, ...(turn1.steps ?? []), ...resultSteps],
          system_instruction: systemInstruction,
          tools: activeTools,
          generation_config: { thinking_level: thinkingLevel },
          store: false,
        });

        const turn2Sources = extractCitationsFromSteps(turn2?.steps);
        if (turn2Sources.length > 0) {
          richContent.sources = mergeSources(richContent.sources || [], turn2Sources);
        }

        const finalText = String(turn2?.output_text || "");
        if (finalText.trim()) {
          return {
            text: finalText,
            richContent: hasRichContent(richContent) ? richContent : undefined,
            streamed: false,
          };
        }
      }
    } catch (err: any) {
      console.warn(`[Aetrix AI] Error on ${currentModel}:`, err?.message || err);
      if (streamedAny && accumulatedText.trim()) {
        return {
          text: accumulatedText,
          richContent: hasRichContent(richContent) ? richContent : undefined,
          streamed: true,
        };
      }
      const shouldRetry = recordModelError(currentModel, err);
      if (!shouldRetry) {
        throw err;
      }
    }
  }

  // Last-resort fast transcript fallback when structured multi-turn replay fails
  if (Array.isArray(singleTurnInput) && inputSteps.length > 1) {
    const transcript = inputSteps
      .map((step) => {
        const roleLabel = step.type === "user_input" ? "User" : "Assistant";
        const txt = (step.content || [])
          .filter((b: any) => b.type === "text" && b.text)
          .map((b: any) => b.text)
          .join("\n");
        return `${roleLabel}: ${txt}`;
      })
      .join("\n\n");

    const interaction = await ai.interactions.create({
      model: "gemini-3.5-flash-lite",
      input: transcript,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: "minimal" },
      store: false,
    });

    const text = String(interaction?.output_text || "");
    if (text.trim()) {
      return {
        text,
        richContent: hasRichContent(richContent) ? richContent : undefined,
        streamed: false,
      };
    }
  }

  throw new Error("No response received from AI service.");
}
