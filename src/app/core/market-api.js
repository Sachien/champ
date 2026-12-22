import { todayISO } from "./formatters.js";

/**
 * @typedef {Object} LtpQuote
 * @property {string} symbol
 * @property {number} ltp
 * @property {number} prevClose
 * @property {number} change
 * @property {number} changePct
 * @property {string} updatedAt
 */

/**
 * @typedef {Object} LtpResponse
 * @property {LtpQuote[]} ltps
 * @property {Record<string, Record<string, number>>} ltpMap
 * @property {string} [timestamp]
 */

const ltpCache = new Map();

function previousCalendarDateISO(dateISO) {
  const date = new Date(`${dateISO}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/**
 * Converts a stock list API response into normalized quotes and a dated LTP map.
 * @param {{ stocks?: Array<Object>, timestamp?: string }} data
 * @returns {LtpResponse}
 */
export function parseStockListResponse(data) {
  if (!Array.isArray(data?.stocks)) {
    throw new Error("Stock API response must contain a stocks array");
  }
  const timestamp = String(data.timestamp || "");
  const latestDate = /^\d{4}-\d{2}-\d{2}/.test(timestamp)
    ? timestamp.slice(0, 10)
    : todayISO();
  const prevDate = previousCalendarDateISO(latestDate);

  const ltps = [];
  const ltpMap = {};
  for (const stock of data.stocks) {
    const symbol = String(stock?.symbol || "")
      .trim()
      .toUpperCase();
    const ltp = Number(stock?.last_price);
    const change = Number(stock?.change);
    const changePct = Number(stock?.percent_change);
    if (!symbol || !Number.isFinite(ltp) || ltp <= 0) continue;

    const prevClose = Number.isFinite(change)
      ? Number((ltp - change).toFixed(4))
      : null;
    const quote = {
      symbol,
      ltp,
      prevClose,
      change: Number.isFinite(change) ? change : 0,
      changePct: Number.isFinite(changePct) ? changePct : 0,
      updatedAt: timestamp || latestDate,
    };
    ltps.push(quote);
    ltpMap[symbol] = {
      ...(prevClose !== null && prevClose > 0 ? { [prevDate]: prevClose } : {}),
      [latestDate]: ltp,
    };
  }
  return { ltps, ltpMap, timestamp };
}

/**
 * Converts a copied market LTP response into an NSE quote map.
 * @param {string} jsonString
 * @returns {Record<string, { ltp: number }>}
 */
export function parseLtpResponse(jsonString) {
  let data;
  try {
    data = JSON.parse(jsonString);
  } catch {
    throw new Error("Paste a valid JSON LTP response");
  }
  if (Array.isArray(data) && !Array.isArray(data.ltps)) {
    const symbolIndices = data.flatMap((value, index) =>
      value === "symbol" && typeof data[index + 1] === "string"
        ? [index + 1]
        : [],
    );
    // Compact server payloads may omit repeated field names; symbols appear after their quote values.
    const candidates = [
      ...symbolIndices,
      ...data.flatMap((value, index) =>
        typeof value === "string" &&
        /^[A-Z][A-Z0-9._&-]+$/.test(value) &&
        !["NSE", "NFO", "BSE", "symbol"].includes(value)
          ? [index]
          : [],
      ),
    ].filter((index, position, all) => all.indexOf(index) === position);

    const quotes = {};
    for (const index of candidates) {
      const symbol = data[index];
      const numbers = data
        .slice(0, index)
        .filter((value) => typeof value === "number");
      const ltp = numbers.at(-2);
      if (!Number.isFinite(ltp) || ltp <= 0) continue;
      quotes[symbol] = { ltp };
    }
    if (Object.keys(quotes).length) return quotes;
    throw new Error("LTP response must contain a non-empty ltps array");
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
      const ltp = Number(item?.close);
      if (!symbol || !Number.isFinite(ltp) || ltp <= 0) {
        throw new Error(
          `LTP response contains an invalid quote at index ${index}`,
        );
      }
      return [symbol, { ltp }];
    }),
  );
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
  ltpCache.clear();
}

/**
 * Fetches Last Traded Prices from GET /stock/list?symbols=...&res=num.
 * Isolated from user journal storage; throws on network or HTTP errors so callers can fall back.
 * @param {string[]} symbols
 * @returns {Promise<LtpResponse>}
 */
export async function fetchLTPs(symbols) {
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
    return { ltps: [], ltpMap: {} };
  }

  const url = `${marketApiBaseUrl}/stock/list?symbols=${encodeURIComponent(unique.join(","))}&res=num`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const parsed = parseStockListResponse(data);
  parsed.ltps.forEach((q) => ltpCache.set(`NSE:${q.symbol}`, q));
  return parsed;
}
