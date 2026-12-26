import { readApiResponse } from "./api-response.js";
import { fetchStockList } from "./market-api.js";
import {
  datedQuote,
  normalizeSymbol,
  utcTimestampToLocalDateISO,
} from "./quote-parsing.js";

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

export async function fetchStockQuotes(symbols, options) {
  const response = await fetchStockList(symbols, options);
  return parseStockListResponse(await readApiResponse(response));
}
