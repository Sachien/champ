import { LTP_CACHE_KEY } from "../../core/journal-storage.js";

function formatLocalDateTime(date) {
  const pad = (value) => String(value).padStart(2, "0");
  const offset = -date.getTimezoneOffset();
  const offsetSign = offset >= 0 ? "+" : "-";
  const offsetHours = Math.floor(Math.abs(offset) / 60);
  const offsetMinutes = Math.abs(offset) % 60;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${offsetSign}${pad(offsetHours)}:${pad(offsetMinutes)}`;
}

export function clearStoredMarketLtpCache() {
  localStorage.removeItem(LTP_CACHE_KEY);
}

export function loadStoredMarketLtpCache(date) {
  const storedCache = localStorage.getItem(LTP_CACHE_KEY);
  if (!storedCache) return null;

  let parsed;
  try {
    parsed = JSON.parse(storedCache);
  } catch (error) {
    console.warn("Invalid saved market LTP cache:", error);
    return null;
  }
  if (
    parsed?.date !== date ||
    !parsed.ltpMap ||
    typeof parsed.ltpMap !== "object"
  ) {
    return null;
  }

  const ltpMap = Object.fromEntries(
    Object.entries(parsed.ltpMap).filter(
      ([, datedQuotes]) => datedQuotes && typeof datedQuotes === "object",
    ),
  );
  const parsedUpdatedAt =
    typeof parsed.updatedAt === "string" ? new Date(parsed.updatedAt) : null;
  const updatedAt =
    parsedUpdatedAt && Number.isFinite(parsedUpdatedAt.getTime())
      ? formatLocalDateTime(parsedUpdatedAt)
      : "";
  if (
    Object.hasOwn(parsed, "ltps") ||
    Object.hasOwn(parsed, "marketApiUrl") ||
    (updatedAt && parsed.updatedAt !== updatedAt)
  ) {
    const migratedCache = { date, ltpMap };
    if (updatedAt) migratedCache.updatedAt = updatedAt;
    localStorage.setItem(LTP_CACHE_KEY, JSON.stringify(migratedCache));
  }
  return { ltpMap, updatedAt };
}

export function saveStoredMarketLtpCache(date, ltpMap, updatedAt) {
  const cacheUpdatedAt =
    updatedAt === undefined ? formatLocalDateTime(new Date()) : updatedAt;
  localStorage.setItem(
    LTP_CACHE_KEY,
    JSON.stringify({
      date,
      ...(cacheUpdatedAt ? { updatedAt: cacheUpdatedAt } : {}),
      ltpMap,
    }),
  );
  return cacheUpdatedAt || "";
}

export function normalizeCachedMarketLtpMap(ltpMap) {
  return Object.fromEntries(
    Object.entries(ltpMap).map(([symbol, quote]) => [
      symbol,
      quote?.cash || quote?.futures
        ? { cash: quote.cash || {}, futures: quote.futures || {} }
        : { cash: quote || {}, futures: {} },
    ]),
  );
}
