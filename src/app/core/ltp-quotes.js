import { todayISO } from "./formatters.js";
import { getPreviousWorkingDayISO, isWorkingDay } from "../utils/dates.js";

/**
 * Resolves a transient quote or the newest entry in a symbol's dated LTP map.
 * @returns {{ ltp: number, date?: string }|null}
 */
export function getLatestLtpQuote(value) {
  if (typeof value === "number" && Number.isFinite(value))
    return { ltp: value };
  if (
    value?.ltp !== undefined &&
    value.ltp !== null &&
    Number.isFinite(Number(value.ltp))
  )
    return {
      ...value,
      date: value.date || value.updatedAt?.slice(0, 10),
    };
  const latest = Object.entries(value || {})
    .filter(
      ([date, price]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        price !== null &&
        Number.isFinite(Number(price)),
    )
    .sort(([dateA], [dateB]) => dateB.localeCompare(dateA))[0];
  return latest ? { ltp: Number(latest[1]), date: latest[0] } : null;
}

export function getFutureLtpSnapshots(futuresByExpiry, futureMonth) {
  const wantedMonth = String(futureMonth || "")
    .trim()
    .toLowerCase();
  return (
    Object.entries(futuresByExpiry || {})
      .filter(([expiry]) => {
        const month = /^\d{4}-(\d{2})-\d{2}$/.exec(expiry)?.[1];
        return (
          month &&
          new Date(2000, Number(month) - 1)
            .toLocaleString("en", {
              month: "short",
            })
            .toLowerCase() === wantedMonth
        );
      })
      .sort(([expiryA], [expiryB]) => expiryA.localeCompare(expiryB))[0]?.[1] ||
    {}
  );
}

function getApiLtpSnapshots(trade, apiLtpMap) {
  const quote = apiLtpMap[trade.symbol];
  if (!quote?.cash && !quote?.futures) return quote || {};
  if (!String(trade.future || "").trim()) return quote.cash || {};
  return getFutureLtpSnapshots(quote.futures, trade.future);
}

/**
 * Resolves the effective CMP quote using priority: ltpOverrides > apiLtpMap > ltpMap > avgEntry.
 * @returns {{ cmp: number, cmpSource: string, cmpDate: string|null }}
 */
export function resolveCmpQuote(
  symbol,
  avgEntry,
  ltpMap = {},
  ltpOverrides = {},
  apiLtpMap = {},
  future = "",
) {
  const overrideQuote = getLatestLtpQuote(ltpOverrides[symbol]);
  const apiQuote = getLatestLtpQuote(
    getApiLtpSnapshots({ symbol, future }, apiLtpMap),
  );
  const importedQuote = getLatestLtpQuote(ltpMap[symbol]);
  if (overrideQuote) {
    return {
      cmp: Number(overrideQuote.ltp),
      cmpSource: "override",
      cmpDate: overrideQuote.date || null,
    };
  }
  if (apiQuote) {
    return {
      cmp: Number(apiQuote.ltp),
      cmpSource: "api",
      cmpDate: apiQuote.date || null,
    };
  }
  if (importedQuote) {
    return {
      cmp: Number(importedQuote.ltp),
      cmpSource: "importedQuote",
      cmpDate: importedQuote.date || null,
    };
  }
  return { cmp: Number(avgEntry), cmpSource: "avgEntry", cmpDate: null };
}

/**
 * Returns the gross value change between the latest consecutive working-day snapshots.
 * Includes dated trade entries and exits between snapshots; charges are excluded.
 * Priority per date: ltpOverrides > apiLtpMap > ltpMap.
 * @returns {{ delta: number, previous: { date: string, price: number, source: string }, latest: { date: string, price: number, source: string } }|null}
 */
export function getTradeLtpDeltaDetails(
  trade,
  ltpMap = {},
  ltpOverrides = {},
  apiLtpMap = {},
) {
  const snapshots = ltpMap[trade.symbol] || {};
  const apiSnapshots = getApiLtpSnapshots(trade, apiLtpMap);
  const overrides = ltpOverrides[trade.symbol] || {};
  const today = todayISO();
  const priceForDate = (date) =>
    Number(overrides[date] ?? apiSnapshots[date] ?? snapshots[date]);
  const sourceForDate = (date) =>
    overrides[date] !== undefined
      ? "Override"
      : apiSnapshots[date] !== undefined
        ? "API"
        : "LTP";
  const dates = [
    ...new Set([
      ...Object.keys(snapshots),
      ...Object.keys(apiSnapshots),
      ...Object.keys(overrides),
    ]),
  ]
    .filter(
      (date) =>
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        date <= today &&
        isWorkingDay(date) &&
        Number.isFinite(priceForDate(date)),
    )
    .sort((dateA, dateB) => dateB.localeCompare(dateA));
  if (!dates.length) return null;

  const latestDate = dates[0];
  const previousDate = getPreviousWorkingDayISO(latestDate);
  if (!dates.includes(previousDate)) return null;
  const latestPrice = priceForDate(latestDate);
  const previousPrice = priceForDate(previousDate);

  const previousQty = (trade.legs || []).reduce((qty, leg) => {
    if (leg.side !== "ENTRY" && leg.side !== "EXIT") return qty;
    return leg.date <= previousDate
      ? qty +
          (leg.side === "ENTRY" ? Number(leg.qty || 0) : -Number(leg.qty || 0))
      : qty;
  }, 0);
  if (previousQty <= 0) return null;

  let laterEntryCost = 0;
  let laterExitValue = 0;
  let latestQty = 0;
  for (const leg of trade.legs || []) {
    if (leg.side !== "ENTRY" && leg.side !== "EXIT") continue;
    const qty = Number(leg.qty || 0);
    if (leg.date > previousDate && leg.date <= latestDate) {
      if (leg.side === "ENTRY") laterEntryCost += qty * Number(leg.price);
      else laterExitValue += qty * Number(leg.price);
      latestQty += leg.side === "ENTRY" ? qty : -qty;
    }
  }
  latestQty += previousQty;
  const direction = trade.type === "Short" ? -1 : 1;
  const delta =
    direction *
    (Math.max(0, latestQty) * latestPrice +
      laterExitValue -
      laterEntryCost -
      previousQty * previousPrice);
  return {
    delta,
    previous: {
      date: previousDate,
      price: previousPrice,
      source: sourceForDate(previousDate),
    },
    latest: {
      date: latestDate,
      price: latestPrice,
      source: sourceForDate(latestDate),
    },
  };
}
