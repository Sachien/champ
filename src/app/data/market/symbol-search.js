import { readApiResponse } from "./api-response.js";
import { fetchSymbolSearch } from "./market-api.js";

const symbolSearchCache = new Map();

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
