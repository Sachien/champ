import { MOCK_STOCK_META, generateMockOHLCV } from "./mock-data.js";

/**
 * @typedef {Object} LtpQuote
 * @property {string} symbol
 * @property {string} exchange
 * @property {number} ltp
 * @property {number} prevClose
 * @property {number} changePct
 * @property {string} updatedAt
 */

/**
 * @typedef {Object} LtpResponse
 * @property {LtpQuote[]} ltps
 */

/**
 * @typedef {Object} OhlcvEntry
 * @property {string} date
 * @property {number} open
 * @property {number} high
 * @property {number} low
 * @property {number} close
 * @property {number} volume
 */

/**
 * @typedef {Object} ChartOhlcvResponse
 * @property {string} ticker
 * @property {'DAILY'|'WEEKLY'} timeframe
 * @property {number} peekBars
 * @property {OhlcvEntry[]} entries
 */

const ltpCache = new Map();
const chartCache = new Map();

/**
 * Converts a copied market LTP response into an exchange-qualified quote map.
 * @param {string} jsonString
 * @returns {Record<string, { symbol: string, exchange: string, ltp: number, date: string }>}
 */
export function parseLtpResponse(jsonString) {
  let data;
  try {
    data = JSON.parse(jsonString);
  } catch {
    throw new Error("Paste a valid JSON LTP response");
  }
  if (!Array.isArray(data?.ltps) || data.ltps.length === 0) {
    throw new Error("LTP response must contain a non-empty ltps array");
  }

  return Object.fromEntries(
    data.ltps.map((item, index) => {
      const symbol =
        typeof item?.ticker?.symbol === "string"
          ? item.ticker.symbol.trim()
          : "";
      const exchange =
        typeof item?.ticker?.exchange === "string"
          ? item.ticker.exchange.trim()
          : "";
      const ltp = Number(item?.close);
      const date = item?.date;
      if (
        !symbol ||
        !exchange ||
        !Number.isFinite(ltp) ||
        ltp <= 0 ||
        typeof date !== "string" ||
        !date
      ) {
        throw new Error(
          `LTP response contains an invalid quote at index ${index}`,
        );
      }
      return [`${exchange}:${symbol}`, { symbol, exchange, ltp, date }];
    }),
  );
}

/** Optional base URL if user connects a read-only external market proxy; empty = offline mock mode. */
let marketApiBaseUrl = "";

/**
 * Configures an optional read-only external market API base URL.
 * @param {string} baseUrl
 */
export function setMarketApiBaseUrl(baseUrl) {
  marketApiBaseUrl = String(baseUrl || "").replace(/\/$/, "");
}

/** Clears cached LTP and OHLCV entries. */
export function clearMarketCache() {
  ltpCache.clear();
  chartCache.clear();
}

/**
 * Fetches Last Traded Prices matching GET /market/ltps?symbols=...
 * Isolated from user journal storage with caching and deterministic mock fallback.
 * @param {string[]} symbols
 * @param {string} [exchange='NSE']
 * @returns {Promise<LtpResponse>}
 */
export async function fetchLTPs(symbols, exchange = "NSE") {
  const unique = [...new Set((symbols || []).filter(Boolean))];
  const now = new Date().toISOString();

  if (marketApiBaseUrl && unique.length > 0) {
    try {
      const url = `${marketApiBaseUrl}/market/ltps?exchange=${encodeURIComponent(exchange)}&symbols=${encodeURIComponent(unique.join(","))}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.ltps)) {
          data.ltps.forEach((q) => ltpCache.set(`${exchange}:${q.symbol}`, q));
          return data;
        }
      }
    } catch {
      // Fall back seamlessly to local cache / mock quotes
    }
  }

  const ltps = unique.map((symbol) => {
    const key = `${exchange}:${symbol}`;
    if (ltpCache.has(key)) return ltpCache.get(key);
    const meta = MOCK_STOCK_META[symbol];
    const ltp = meta ? meta.ltp : 1000;
    const prevClose = meta ? meta.prevClose : 995;
    const changePct = prevClose
      ? Number((((ltp - prevClose) / prevClose) * 100).toFixed(2))
      : 0;
    const quote = {
      symbol,
      exchange,
      ltp,
      prevClose,
      changePct,
      updatedAt: now,
    };
    ltpCache.set(key, quote);
    return quote;
  });

  return { ltps };
}

/**
 * Fetches OHLCV chart bars matching:
 * GET /market/chart/{TICKER}?exchange=NSE&date=YYYY-MM-DD&timeframe=DAILY&peekBars=0
 * @param {{ ticker: string, exchange?: string, date: string, timeframe?: 'DAILY'|'WEEKLY', peekBars?: number }} params
 * @returns {Promise<ChartOhlcvResponse>}
 */
export async function fetchChartOHLCV({
  ticker,
  exchange = "NSE",
  date,
  timeframe = "DAILY",
  peekBars = 0,
}) {
  const tf = String(timeframe).toUpperCase() === "WEEKLY" ? "WEEKLY" : "DAILY";
  const cacheKey = `${exchange}:${ticker}:${date}:${tf}:${peekBars}`;
  if (chartCache.has(cacheKey)) return chartCache.get(cacheKey);

  if (marketApiBaseUrl) {
    try {
      const qs = new URLSearchParams({
        exchange,
        date: date || "",
        timeframe: tf,
        peekBars: String(peekBars),
      });
      const res = await fetch(
        `${marketApiBaseUrl}/market/chart/${encodeURIComponent(ticker)}?${qs}`,
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.entries)) {
          chartCache.set(cacheKey, data);
          return data;
        }
      }
    } catch {
      // Fall back seamlessly to deterministic mock OHLCV bars
    }
  }

  const payload = {
    ticker,
    timeframe: tf,
    peekBars: Number(peekBars) || 0,
    entries: generateMockOHLCV(ticker, date, tf, Number(peekBars) || 0),
  };
  chartCache.set(cacheKey, payload);
  return payload;
}
