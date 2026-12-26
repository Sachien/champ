import { todayISO } from "./formatters.js";
import { getPreviousWorkingDayISO, isWorkingDay } from "../utils/dates.js";

function utcTimestampToLocalDateISO(timestamp) {
  const raw = String(timestamp || "").trim();
  if (!raw) return todayISO();
  const normalized = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(
    raw,
  )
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

function datedQuote(lastPrice, change, latestDate) {
  const ltp = Number(lastPrice);
  if (!Number.isFinite(ltp) || ltp <= 0) return null;
  const amountChanged = Number(change);
  const prevDate = getPreviousWorkingDayISO(latestDate);
  const previousPrice = Number.isFinite(amountChanged)
    ? Number((ltp - amountChanged).toFixed(4))
    : null;
  return {
    ...(previousPrice !== null && previousPrice > 0
      ? { [prevDate]: previousPrice }
      : {}),
    [latestDate]: ltp,
  };
}

function normalizeSymbol(value) {
  return String(value || "")
    .trim()
    .toUpperCase();
}

/**
 * Converts a stock-list response into dated cash quotes.
 * @param {{ stocks?: Array<Object>, timestamp?: string }} data
 */
export function parseStockListResponse(data) {
  if (!Array.isArray(data?.stocks)) {
    throw new Error("Stock API response must contain a stocks array");
  }
  const timestamp = String(data.timestamp || "");
  const latestDate = utcTimestampToLocalDateISO(timestamp);
  const ltpMap = {};
  const failedSymbols = [];

  for (const stock of data.stocks) {
    const symbol = normalizeSymbol(stock?.symbol);
    if (stock?.error) {
      if (symbol) failedSymbols.push(symbol);
      continue;
    }
    const quote = datedQuote(stock?.last_price, stock?.change, latestDate);
    if (!symbol || !quote) continue;
    ltpMap[symbol] = { cash: quote };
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

function expiryDateISO(expiryDate) {
  const match = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(
    String(expiryDate || "").trim(),
  );
  if (!match) return "";
  const month = new Date(`${match[2]} 1, 2000`).getMonth() + 1;
  if (Number.isNaN(month)) return "";
  return `${match[3]}-${String(month).padStart(2, "0")}-${match[1].padStart(2, "0")}`;
}

/**
 * Converts a futures-list response into dated quotes keyed by contract expiry.
 * @param {{ results?: Array<Object>, timestamp?: string }} data
 */
export function parseFuturesListResponse(data) {
  if (!Array.isArray(data?.results)) {
    throw new Error("Futures API response must contain a results array");
  }
  const timestamp = String(data.timestamp || "");
  const latestDate = utcTimestampToLocalDateISO(timestamp);
  const ltpMap = {};
  const failedSymbols = [];

  for (const result of data.results) {
    const symbol = normalizeSymbol(result?.symbol);
    if (!symbol) continue;
    if (result?.status !== "success" || !Array.isArray(result.futures)) {
      failedSymbols.push(symbol);
      continue;
    }

    const contracts = {};
    for (const future of result.futures) {
      const expiry = expiryDateISO(future?.expiry_date);
      const quote = datedQuote(future?.last_price, future?.change, latestDate);
      if (expiry && quote) contracts[expiry] = quote;
    }
    if (!Object.keys(contracts).length) {
      failedSymbols.push(symbol);
      continue;
    }
    ltpMap[symbol] = { futures: contracts };
  }

  return {
    ltpMap,
    failedSymbols,
    allFailed:
      data.results.length > 0 && failedSymbols.length === data.results.length,
    timestamp,
  };
}

export function parseSymbolSearchResponse(data) {
  if (data?.status !== "success" || !Array.isArray(data?.results)) {
    throw new Error("Symbol search response must contain successful results.");
  }
  return data.results
    .filter((result) => String(result?.symbol || "").trim())
    .map((result) => ({
      symbol: String(result.symbol).trim().toUpperCase(),
      name: String(result.company_name || "").trim(),
    }));
}
