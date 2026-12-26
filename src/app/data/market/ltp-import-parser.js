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
