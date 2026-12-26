import { readApiResponse } from "./api-response.js";
import { fetchFuturesList } from "./market-api.js";
import {
  datedQuote,
  normalizeSymbol,
  utcTimestampToLocalDateISO,
} from "./quote-parsing.js";

function expiryDateISO(expiryDate) {
  const match = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(
    String(expiryDate || "").trim(),
  );
  if (!match) return "";
  const month = new Date(`${match[2]} 1, 2000`).getMonth() + 1;
  if (Number.isNaN(month)) return "";
  return `${match[3]}-${String(month).padStart(2, "0")}-${match[1].padStart(2, "0")}`;
}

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

export async function fetchFuturesQuotes(symbols, options) {
  const response = await fetchFuturesList(symbols, options);
  return parseFuturesListResponse(await readApiResponse(response));
}
