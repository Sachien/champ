/**
 * @typedef {Object} LtpQuote
 * @property {string} symbol
 * @property {number} ltp
 * @property {number} prevClose
 * @property {number} changePct
 * @property {string} updatedAt
 */

/**
 * @typedef {Object} LtpResponse
 * @property {LtpQuote[]} ltps
 */

const ltpCache = new Map();

/**
 * Converts a copied market LTP response into an NSE quote map.
 * @param {string} jsonString
 * @returns {Record<string, { symbol: string, ltp: number, date: string }>}
 */
export function parseLtpResponse(jsonString) {
  let data;
  try {
    data = JSON.parse(jsonString);
  } catch {
    throw new Error("Paste a valid JSON LTP response");
  }
  if (Array.isArray(data) && !Array.isArray(data.ltps)) {
    const date = data.find(
      (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value),
    );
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
      if (!Number.isFinite(ltp) || ltp <= 0 || !date) continue;
      quotes[`NSE:${symbol}`] = { symbol, ltp, date };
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
      const date = item?.date;
      if (
        !symbol ||
        !Number.isFinite(ltp) ||
        ltp <= 0 ||
        typeof date !== "string" ||
        !date
      ) {
        throw new Error(
          `LTP response contains an invalid quote at index ${index}`,
        );
      }
      return [`NSE:${symbol}`, { symbol, ltp, date }];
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

/** Clears cached LTP entries. */
export function clearMarketCache() {
  ltpCache.clear();
}

/**
 * Fetches Last Traded Prices matching GET /market/ltps?symbols=...
 * Isolated from user journal storage with caching and deterministic mock fallback.
 * @param {string[]} symbols
 * @returns {Promise<LtpResponse>}
 */
export async function fetchLTPs(symbols) {
  const unique = [...new Set((symbols || []).filter(Boolean))];

  if (marketApiBaseUrl && unique.length > 0) {
    try {
      const url = `${marketApiBaseUrl}/market/ltps?exchange=NSE&symbols=${encodeURIComponent(unique.join(","))}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.ltps)) {
          data.ltps.forEach((q) => ltpCache.set(`NSE:${q.symbol}`, q));
          return data;
        }
      }
    } catch {
      // Fall back seamlessly to local cache / mock quotes
    }
  }

  return { ltps: [] };
}
