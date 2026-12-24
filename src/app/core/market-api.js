import { todayISO } from "./formatters.js";
import { getPreviousWorkingDayISO, isWorkingDay } from "../utils/dates.js";
import {
  clearStoredMarketLtpCache,
  loadStoredMarketLtpCache,
  saveStoredMarketLtpCache,
} from "./market-ltp-cache.js";

export { parseLtpResponse } from "./market-ltp-parser.js";

/**
 * @typedef {Object} ParsedStockListResponse
 * @property {Record<string, Record<string, number>>} ltpMap
 * @property {string[]} failedSymbols
 * @property {boolean} allFailed
 * @property {string} [updatedAt]
 * @property {string} [timestamp]
 */

/**
 * @typedef {Object} FetchLtpResponse
 * @property {Record<string, Record<string, number>>} ltpMap
 * @property {string[]} failedSymbols
 * @property {boolean} allFailed
 * @property {string} [timestamp]
 */

function utcTimestampToLocalDateISO(timestamp) {
  const raw = String(timestamp || "").trim();
  if (!raw) return todayISO();
  const normalized = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(raw)
    ? `${raw.replace(" ", "T")}Z`
    : /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? `${raw}T00:00:00Z`
      : raw;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return todayISO();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const localDate = `${year}-${month}-${day}`;
  const minutesOfDay = date.getHours() * 60 + date.getMinutes();
  return minutesOfDay < 9 * 60 + 15 || !isWorkingDay(localDate)
    ? getPreviousWorkingDayISO(localDate)
    : localDate;
}

/**
 * Converts a stock list API response into a dated LTP map.
 * @param {{ stocks?: Array<Object>, timestamp?: string }} data
 * @returns {ParsedStockListResponse}
 */
export function parseStockListResponse(data) {
  if (!Array.isArray(data?.stocks)) {
    throw new Error("Stock API response must contain a stocks array");
  }
  const timestamp = String(data.timestamp || "");
  const latestDate = utcTimestampToLocalDateISO(timestamp);
  const prevDate = getPreviousWorkingDayISO(latestDate);

  const ltpMap = {};
  const failedSymbols = [];
  for (const stock of data.stocks) {
    const symbol = String(stock?.symbol || "")
      .trim()
      .toUpperCase();
    if (stock?.error) {
      if (symbol) failedSymbols.push(symbol);
      continue;
    }
    const ltp = Number(stock?.last_price);
    const change = Number(stock?.change);
    if (!symbol || !Number.isFinite(ltp) || ltp <= 0) continue;

    const prevClose = Number.isFinite(change)
      ? Number((ltp - change).toFixed(4))
      : null;
    ltpMap[symbol] = {
      ...(prevClose !== null && prevClose > 0 ? { [prevDate]: prevClose } : {}),
      [latestDate]: ltp,
    };
  }
  return {
    ltpMap,
    failedSymbols,
    allFailed:
      data.stocks.length > 0 &&
      data.stocks.every((stock) => Boolean(stock?.error)),
    timestamp,
  };
}

/** External read-only stock API base URL. */
let marketApiBaseUrl = "";

/**
 * Configures an optional read-only external market API base URL.
 * @param {string} baseUrl
 */
export function setMarketApiBaseUrl(baseUrl) {
  marketApiBaseUrl = String(baseUrl || "").trim().replace(/\/$/, "");
}

/** Clears cached LTP entries. */
export function clearMarketCache() {
  clearStoredMarketLtpCache();
}

/**
 * Fetches Last Traded Prices from GET /stock/list?symbols=...&res=num.
 * Isolated from user journal storage; throws on network or HTTP errors so callers can fall back.
 * @param {string[]} symbols
 * @param {{ forceRefresh?: boolean }} [options]
 * @returns {Promise<FetchLtpResponse>}
 */
export async function fetchLTPs(symbols, { forceRefresh = false } = {}) {
  const unique = [
    ...new Set(
      (symbols || [])
        .map((s) =>
          String(s || "")
            .trim()
            .toUpperCase(),
        )
        .filter(Boolean),
    ),
  ];
  if (!marketApiBaseUrl || unique.length === 0) {
    return { ltpMap: {}, failedSymbols: [], allFailed: false };
  }

  const cacheDate = todayISO();
  const cached = loadStoredMarketLtpCache(cacheDate);
  const cachedLtpMap = cached?.ltpMap || {};
  let updatedAt = cached?.updatedAt || "";
  const missingSymbols = forceRefresh
    ? unique
    : unique.filter((symbol) => !Object.hasOwn(cachedLtpMap, symbol));
  let apiResponse = null;
  if (missingSymbols.length) {
    const url = `${marketApiBaseUrl}/stock/list?symbols=${encodeURIComponent(missingSymbols.join(","))}&res=num`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    apiResponse = parseStockListResponse(await res.json());
    Object.assign(cachedLtpMap, apiResponse.ltpMap);
    if (Object.keys(apiResponse.ltpMap).length) {
      updatedAt = saveStoredMarketLtpCache(cacheDate, cachedLtpMap);
    }
  }

  const ltpMap = Object.fromEntries(
    unique
      .filter((symbol) => Object.hasOwn(cachedLtpMap, symbol))
      .map((symbol) => [symbol, cachedLtpMap[symbol]]),
  );
  return {
    ltpMap,
    failedSymbols: apiResponse?.failedSymbols || [],
    allFailed:
      Boolean(apiResponse?.allFailed) &&
      (forceRefresh || Object.keys(ltpMap).length === 0),
    ...(updatedAt ? { updatedAt } : {}),
    ...(apiResponse?.timestamp ? { timestamp: apiResponse.timestamp } : {}),
  };
}
