let marketApiBaseUrl = "";

export function setMarketApiBaseUrl(baseUrl) {
  marketApiBaseUrl = String(baseUrl || "")
    .trim()
    .replace(/\/$/, "");
}

export function isMarketApiConfigured() {
  return Boolean(marketApiBaseUrl);
}

function request(path, { signal } = {}) {
  if (!marketApiBaseUrl) throw new Error("Market API URL is not configured.");
  return fetch(`${marketApiBaseUrl}${path}`, { signal });
}

export function fetchStockList(symbols, options) {
  const query = new URLSearchParams({
    symbols: symbols.join(","),
    res: "num",
  });
  return request(`/stock/list?${query}`, options);
}

export function fetchFuturesList(symbols, options) {
  const query = new URLSearchParams({ symbols: symbols.join(",") });
  return request(`/futures/list?${query}`, options);
}

export function fetchSymbolSearch(query, options) {
  return request(`/search?q=${encodeURIComponent(query)}`, options);
}
