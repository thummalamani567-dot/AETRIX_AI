export const DEFAULT_TIMEZONE = "Asia/Kolkata";

export interface LiveDateSnapshot {
  timezone: string;
  timezoneLabel: string;
  isoTimestampUtc: string;
  todayIso: string;
  todayFormatted: string;
  todayWeekday: string;
  currentMonth: string;
  currentYear: number;
  currentTime12: string;
  currentTime24: string;
  yesterdayIso: string;
  yesterdayFormatted: string;
  yesterdayWeekday: string;
  tomorrowIso: string;
  tomorrowFormatted: string;
  tomorrowWeekday: string;
  dayAfterTomorrowFormatted: string;
  dayBeforeYesterdayFormatted: string;
}

function resolveValidTimezone(requested?: unknown): string {
  if (typeof requested !== "string" || !requested.trim()) {
    return DEFAULT_TIMEZONE;
  }
  const candidate = requested.trim();
  try {
    Intl.DateTimeFormat("en-US", { timeZone: candidate });
    return candidate;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

function getDatePartsInTimezone(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const pick = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
  return {
    year: pick("year"),
    month: pick("month"),
    day: pick("day"),
    hour: pick("hour"),
    minute: pick("minute"),
    second: pick("second"),
  };
}

function formatCalendarDay(year: number, month: number, dayOffset: number, timeZone: string) {
  // Anchor at 12:00 UTC so adding/subtracting days never shifts across midnight due to DST
  const shifted = new Date(Date.UTC(year, month - 1, dayOffset, 12, 0, 0));
  const isoParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(shifted);

  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
  }).format(shifted);

  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(shifted);

  const monthName = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
  }).format(shifted);

  const shortTz = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "short",
  })
    .formatToParts(new Date())
    .find((p) => p.type === "timeZoneName")?.value;

  return { iso: isoParts, weekday, formatted, monthName, shortTz: shortTz || timeZone };
}

export function getLiveDateSnapshot(requestedTimezone?: unknown, nowDate: Date = new Date()): LiveDateSnapshot {
  const timezone = resolveValidTimezone(requestedTimezone);
  const parts = getDatePartsInTimezone(nowDate, timezone);

  const today = formatCalendarDay(parts.year, parts.month, parts.day, timezone);
  const yesterday = formatCalendarDay(parts.year, parts.month, parts.day - 1, timezone);
  const tomorrow = formatCalendarDay(parts.year, parts.month, parts.day + 1, timezone);
  const dayAfterTomorrow = formatCalendarDay(parts.year, parts.month, parts.day + 2, timezone);
  const dayBeforeYesterday = formatCalendarDay(parts.year, parts.month, parts.day - 2, timezone);

  const currentTime12 = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(nowDate);

  const pad = (n: number) => String(n).padStart(2, "0");
  const currentTime24 = `${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second)}`;

  const tzLabel = timezone === "Asia/Kolkata" ? "IST (Asia/Kolkata, UTC+05:30)" : `${today.shortTz} (${timezone})`;

  return {
    timezone,
    timezoneLabel: tzLabel,
    isoTimestampUtc: nowDate.toISOString(),
    todayIso: today.iso,
    todayFormatted: today.formatted,
    todayWeekday: today.weekday,
    currentMonth: today.monthName,
    currentYear: parts.year,
    currentTime12,
    currentTime24,
    yesterdayIso: yesterday.iso,
    yesterdayFormatted: yesterday.formatted,
    yesterdayWeekday: yesterday.weekday,
    tomorrowIso: tomorrow.iso,
    tomorrowFormatted: tomorrow.formatted,
    tomorrowWeekday: tomorrow.weekday,
    dayAfterTomorrowFormatted: dayAfterTomorrow.formatted,
    dayBeforeYesterdayFormatted: dayBeforeYesterday.formatted,
  };
}

export function buildDateTimeSystemBlock(snapshot: LiveDateSnapshot): string {
  return (
    "**AUTHORITATIVE LIVE SERVER DATE & TIME (ALWAYS USE THIS — NEVER GUESS)**\n" +
    `- Timezone: ${snapshot.timezoneLabel}\n` +
    `- Current Date (Today): ${snapshot.todayFormatted} (${snapshot.todayIso})\n` +
    `- Current Day of Week: ${snapshot.todayWeekday}\n` +
    `- Current Time: ${snapshot.currentTime12} (${snapshot.currentTime24})\n` +
    `- Current Month: ${snapshot.currentMonth}\n` +
    `- Current Year: ${snapshot.currentYear}\n` +
    `- Yesterday: ${snapshot.yesterdayFormatted} (${snapshot.yesterdayIso})\n` +
    `- Tomorrow: ${snapshot.tomorrowFormatted} (${snapshot.tomorrowIso})\n` +
    `- Day Before Yesterday: ${snapshot.dayBeforeYesterdayFormatted}\n` +
    `- Day After Tomorrow: ${snapshot.dayAfterTomorrowFormatted}\n` +
    "- RULES:\n" +
    "  1. Always trust the live server date, weekday, time, and year above over training data.\n" +
    "  2. Never confuse the Aetrix AI app release/publish date with today's actual date.\n" +
    "  3. Compute any other relative date offsets (e.g., next week, in 3 days, last month) directly from Today above."
  );
}

/**
 * Returns an exact, server-clock-verified answer for direct date/time queries
 * so the model can never hallucinate an outdated or wrong date.
 * Returns null for broader questions that should be answered by Gemini with live context.
 */
export function tryAnswerDirectDateTimeQuery(
  rawText: string,
  snapshot: LiveDateSnapshot
): string | null {
  const cleaned = rawText
    .trim()
    .toLowerCase()
    .replace(/[?.!,]+$/g, "")
    .replace(/\s+/g, " ");

  if (!cleaned || cleaned.length > 70) return null;

  // Combined date and time
  if (
    /^(?:what(?:'s| is) )?(?:the )?(?:current )?(?:date and time|date & time|time and date|time & date)(?: right now| now| today)?$/.test(
      cleaned
    )
  ) {
    return `Today is **${snapshot.todayFormatted}** (${snapshot.todayIso}), and the current time is **${snapshot.currentTime12}** (${snapshot.timezoneLabel}).`;
  }

  // Current time
  if (
    /^(?:what(?:'s| is) (?:the )?(?:current |present )?time(?: now| right now| please| in india| today)?|current time|time now|time please|what time is it(?: now| right now)?|tell me the time)$/.test(
      cleaned
    )
  ) {
    return `The current time is **${snapshot.currentTime12}** (${snapshot.currentTime24}) — **${snapshot.timezoneLabel}**.`;
  }

  // Day after tomorrow
  if (
    /^(?:what(?:'s| is| day is| date is) )?(?:the )?(?:date (?:of|for) )?day after tomorrow(?:'s date)?$/.test(
      cleaned
    )
  ) {
    return `The day after tomorrow is **${snapshot.dayAfterTomorrowFormatted}** (${snapshot.timezoneLabel}).`;
  }

  // Day before yesterday
  if (
    /^(?:what(?:'s| is| was| day was| date was) )?(?:the )?(?:date (?:of|for) )?day before yesterday(?:'s date)?$/.test(
      cleaned
    )
  ) {
    return `The day before yesterday was **${snapshot.dayBeforeYesterdayFormatted}** (${snapshot.timezoneLabel}).`;
  }

  // Tomorrow's date or day
  if (
    /^(?:what(?:'s| is| will be) (?:the )?(?:date |day )?(?:of |for )?tomorrow(?:'s)?(?: date| day)?|tomorrow(?:'s)?(?: date| day)?|which day is tomorrow|what day is tomorrow|what date is tomorrow)$/.test(
      cleaned
    )
  ) {
    return `Tomorrow is **${snapshot.tomorrowFormatted}** (${snapshot.tomorrowIso}) — **${snapshot.timezoneLabel}**.`;
  }

  // Yesterday's date or day
  if (
    /^(?:what(?:'s| was| is) (?:the )?(?:date |day )?(?:of |for )?yesterday(?:'s)?(?: date| day)?|yesterday(?:'s)?(?: date| day)?|which day was yesterday|what day was yesterday|what date was yesterday)$/.test(
      cleaned
    )
  ) {
    return `Yesterday was **${snapshot.yesterdayFormatted}** (${snapshot.yesterdayIso}) — **${snapshot.timezoneLabel}**.`;
  }

  // Today's weekday
  if (
    /^(?:which day is today|what day is today|what day is it(?: today)?|today day|today(?:'s)? day|what(?:'s| is) today(?:'s)? day|day today)$/.test(
      cleaned
    )
  ) {
    return `Today is **${snapshot.todayWeekday}** (${snapshot.todayIso}) — **${snapshot.timezoneLabel}**.`;
  }

  // Today's date
  if (
    /^(?:what(?:'s| is) (?:the )?(?:today(?:'s)?|current|present)? ?date(?: today| now)?|today(?:'s)? date|date today|current date|date please|tell me today(?:'s)? date|what date is it(?: today)?|what date is today)$/.test(
      cleaned
    )
  ) {
    return `Today's date is **${snapshot.todayFormatted}** (${snapshot.todayIso}) — **${snapshot.timezoneLabel}**.`;
  }

  // Current year
  if (
    /^(?:what(?:'s| is) (?:the )?(?:current |present |this )?year(?: now| right now)?|current year|which year is (?:it|this)|this year)$/.test(
      cleaned
    )
  ) {
    return `The current year is **${snapshot.currentYear}** (${snapshot.timezoneLabel}).`;
  }

  // Current month
  if (
    /^(?:what(?:'s| is) (?:the )?(?:current |present |this )?month(?: now)?|current month|which month is (?:it|this)|this month)$/.test(
      cleaned
    )
  ) {
    return `The current month is **${snapshot.currentMonth} ${snapshot.currentYear}** (${snapshot.timezoneLabel}).`;
  }

  return null;
}
