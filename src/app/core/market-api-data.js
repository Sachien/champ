import { todayISO } from "./formatters.js";
import {
  fetchFuturesList,
  fetchStockList,
  fetchSymbolSearch,
  isMarketApiConfigured,
} from "./market-api.js";
import {
  parseFuturesListResponse,
  parseStockListResponse,
  parseSymbolSearchResponse,
} from "./market-api-parsers.js";
import { getFutureLtpSnapshots } from "./ltp-quotes.js";
import {
  clearStoredMarketLtpCache,
  loadStoredMarketLtpCache,
  normalizeCachedMarketLtpMap,
  saveStoredMarketLtpCache,
} from "./market-ltp-cache.js";

const symbolSearchCache = new Map();

async function readApiResponse(response) {
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function searchSymbols(query, { signal } = {}) {
  const normalizedQuery = String(query || "").trim();
  if (!normalizedQuery) throw new Error("A symbol search query is required.");
  const cached = symbolSearchCache.get(normalizedQuery);
  if (cached) {
    if (cached.errorMessage) throw new Error(cached.errorMessage);
    return cached.matches.map((match) => ({ ...match }));
  }

  const response = await fetchSymbolSearch(normalizedQuery, { signal });
  if (response.status === 404) {
    let errorData;
    try {
      errorData = await response.json();
    } catch {
      throw new Error("HTTP 404; response was not valid JSON.");
    }
    if (typeof errorData?.message === "string" && errorData.message.trim()) {
      const errorMessage = errorData.message.trim();
      symbolSearchCache.set(normalizedQuery, { errorMessage });
      throw new Error(errorMessage);
    }
  }
  const data = await readApiResponse(response);
  const matches = parseSymbolSearchResponse(data);
  symbolSearchCache.set(normalizedQuery, { matches });
  return matches.map((match) => ({ ...match }));
}

export function clearMarketCache() {
  clearStoredMarketLtpCache();
}

export function pruneMarketLtpCache(trades) {
  const openSymbols = new Set(getRequestedQuoteTypes(trades).keys());
  const cacheDate = todayISO();
  const cached = loadStoredMarketLtpCache(cacheDate);
  if (!cached) {
    clearStoredMarketLtpCache();
    return { ltpMap: {}, updatedAt: "" };
  }

  const cachedLtpMap = normalizeCachedMarketLtpMap(cached.ltpMap);
  const ltpMap = Object.fromEntries(
    Object.entries(cachedLtpMap).filter(([symbol]) => openSymbols.has(symbol)),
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

export async function fetchLTPs(trades, { forceRefresh = false } = {}) {
  const requested = getRequestedQuoteTypes(trades);
  const cacheDate = todayISO();
  const cached = pruneMarketLtpCache(trades);
  const cachedLtpMap = cached.ltpMap;
  let updatedAt = cached.updatedAt;
  if (!isMarketApiConfigured() || !requested.size) {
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
        !Object.keys(getFutureLtpSnapshots(cachedQuote?.futures, month)).length,
    );
    if (kinds.futureMonths.size && (forceRefresh || missingFutureMonth)) {
      futureSymbols.push(symbol);
    }
  }

  const requests = [];
  if (cashSymbols.length) {
    requests.push({
      symbols: cashSymbols,
      kind: "cash",
      fetch: async () =>
        parseStockListResponse(
          await readApiResponse(await fetchStockList(cashSymbols)),
        ),
    });
  }
  if (futureSymbols.length) {
    requests.push({
      symbols: futureSymbols,
      kind: "futures",
      fetch: async () =>
        parseFuturesListResponse(
          await readApiResponse(await fetchFuturesList(futureSymbols)),
        ),
    });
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
