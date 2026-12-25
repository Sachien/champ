import { todayISO } from "./formatters.js";
import {
  parseFuturesListResponse,
  parseStockListResponse,
} from "./market-api-parsers.js";
import { getFutureLtpSnapshots } from "./ltp-quotes.js";
import {
  clearStoredMarketLtpCache,
  loadStoredMarketLtpCache,
  saveStoredMarketLtpCache,
} from "./market-ltp-cache.js";

export { parseLtpResponse } from "./market-ltp-parser.js";
export { parseFuturesListResponse, parseStockListResponse };

/** External read-only stock API base URL. */
let marketApiBaseUrl = "";

/**
 * Configures an optional read-only external market API base URL.
 * @param {string} baseUrl
 */
export function setMarketApiBaseUrl(baseUrl) {
  marketApiBaseUrl = String(baseUrl || "")
    .trim()
    .replace(/\/$/, "");
}

/** Clears cached LTP entries. */
export function clearMarketCache() {
  clearStoredMarketLtpCache();
}

/** Removes cached symbols that have no open cash or futures trade. */
export function pruneMarketLtpCache(trades) {
  const openSymbols = new Set(getRequestedQuoteTypes(trades).keys());
  const cacheDate = todayISO();
  const cached = loadStoredMarketLtpCache(cacheDate);
  if (!cached) {
    clearStoredMarketLtpCache();
    return { ltpMap: {}, updatedAt: "" };
  }

  const cachedLtpMap = normalizeCachedLtpMap(cached.ltpMap);
  const ltpMap = Object.fromEntries(
    Object.entries(cachedLtpMap).filter(([symbol]) =>
      openSymbols.has(symbol),
    ),
  );

  if (!Object.keys(ltpMap).length) {
    clearStoredMarketLtpCache();
    return { ltpMap, updatedAt: "" };
  }
  if (JSON.stringify(ltpMap) !== JSON.stringify(cachedLtpMap)) {
    saveStoredMarketLtpCache(cacheDate, ltpMap, cached.updatedAt || null);
  }
  return { ltpMap, updatedAt: cached.updatedAt };
}

/**
 * Fetches cash and futures LTPs from their respective market API endpoints.
 * Network and HTTP failures are logged and returned as failed symbols with cached quotes.
 * @param {Array<{ symbol: string, future?: string }>} trades
 * @param {{ forceRefresh?: boolean }} [options]
 * @returns {Promise<{ ltpMap: Object, failedSymbols: string[], allFailed: boolean, updatedAt?: string, timestamp?: string }>}
 */
export async function fetchLTPs(trades, { forceRefresh = false } = {}) {
  const requested = getRequestedQuoteTypes(trades);
  const cacheDate = todayISO();
  const cached = pruneMarketLtpCache(trades);
  const cachedLtpMap = cached.ltpMap;
  let updatedAt = cached.updatedAt;
  if (!marketApiBaseUrl || !requested.size) {
    return { ltpMap: {}, failedSymbols: [], allFailed: false };
  }

  const cashSymbols = [];
  const futureSymbols = [];
  for (const [symbol, kinds] of requested) {
    const cachedQuote = cachedLtpMap[symbol];
    if (
      kinds.cash &&
      (forceRefresh || !Object.keys(cachedQuote?.cash || {}).length)
    ) {
      cashSymbols.push(symbol);
    }
    const missingFutureMonth = [...kinds.futureMonths].some(
      (month) =>
        !Object.keys(
          getFutureLtpSnapshots(cachedQuote?.futures, month),
        ).length,
    );
    if (kinds.futureMonths.size && (forceRefresh || missingFutureMonth)) {
      futureSymbols.push(symbol);
    }
  }

  const requests = [];
  if (cashSymbols.length) {
    const url = `${marketApiBaseUrl}/stock/list?symbols=${encodeURIComponent(cashSymbols.join(","))}&res=num`;
    requests.push(
      {
        symbols: cashSymbols,
        kind: "cash",
        fetch: async () => {
          const res = await fetch(url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return parseStockListResponse(await res.json());
        },
      },
    );
  }
  if (futureSymbols.length) {
    const url = `${marketApiBaseUrl}/futures/list?symbols=${encodeURIComponent(futureSymbols.join(","))}`;
    requests.push(
      {
        symbols: futureSymbols,
        kind: "futures",
        fetch: async () => {
          const res = await fetch(url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return parseFuturesListResponse(await res.json());
        },
      },
    );
  }
  const results = await Promise.all(
    requests.map(async (request) => {
      try {
        return { response: await request.fetch() };
      } catch (error) {
        console.error(`Failed to fetch ${request.kind} LTPs:`, error);
        return { failedSymbols: request.symbols };
      }
    }),
  );
  const responses = results.flatMap((result) =>
    result.response ? [result.response] : [],
  );

  for (const response of responses) {
    mergeLtpMaps(cachedLtpMap, response.ltpMap, requested);
  }
  if (responses.some((response) => Object.keys(response.ltpMap).length)) {
    updatedAt = saveStoredMarketLtpCache(cacheDate, cachedLtpMap);
  }

  const ltpMap = Object.fromEntries(
    [...requested.keys()]
      .filter((symbol) => Object.hasOwn(cachedLtpMap, symbol))
      .map((symbol) => [symbol, cachedLtpMap[symbol]]),
  );
  const unmatchedFutureSymbols = [...requested].flatMap(([symbol, kinds]) =>
    [...kinds.futureMonths].some(
      (month) =>
        !Object.keys(
          getFutureLtpSnapshots(cachedLtpMap[symbol]?.futures, month),
        ).length,
    )
      ? [symbol]
      : [],
  );
  const failedSymbols = [
    ...new Set([
      ...results.flatMap((result) => result.failedSymbols || []),
      ...responses.flatMap((response) => response.failedSymbols),
      ...unmatchedFutureSymbols,
    ]),
  ];
  return {
    ltpMap,
    failedSymbols,
    allFailed:
      results.length > 0 &&
      results.every(
        (result) => result.failedSymbols || result.response.allFailed,
      ),
    ...(updatedAt ? { updatedAt } : {}),
    ...(responses.at(-1)?.timestamp
      ? { timestamp: responses.at(-1).timestamp }
      : {}),
  };
}

function getRequestedQuoteTypes(trades) {
  const requested = new Map();
  for (const trade of trades || []) {
    const symbol = String(trade?.symbol || "")
      .trim()
      .toUpperCase();
    if (!symbol) continue;
    const kinds = requested.get(symbol) || {
      cash: false,
      futureMonths: new Set(),
    };
    const futureMonth = String(trade?.future || "").trim();
    if (futureMonth) kinds.futureMonths.add(futureMonth);
    else kinds.cash = true;
    requested.set(symbol, kinds);
  }
  return requested;
}

function normalizeCachedLtpMap(ltpMap) {
  return Object.fromEntries(
    Object.entries(ltpMap).map(([symbol, quote]) => [
      symbol,
      quote?.cash || quote?.futures
        ? { cash: quote.cash || {}, futures: quote.futures || {} }
        : { cash: quote || {}, futures: {} },
    ]),
  );
}

function mergeLtpMaps(target, source, requested) {
  for (const [symbol, quote] of Object.entries(source)) {
    const kinds = requested.get(symbol);
    if (!kinds) continue;
    const existing = target[symbol] || { cash: {}, futures: {} };
    const futures = { ...existing.futures };
    if (kinds.futureMonths.size) {
      for (const [expiry, prices] of Object.entries(quote.futures || {})) {
        futures[expiry] = { ...futures[expiry], ...prices };
      }
    }
    target[symbol] = {
      cash: kinds.cash
        ? { ...existing.cash, ...(quote.cash || {}) }
        : existing.cash,
      futures,
    };
  }
}
