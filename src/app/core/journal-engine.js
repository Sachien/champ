import { computeSummaryMatrix } from "./summary-engine.js";
import { todayISO } from "./formatters.js";
import { getDaysAndTradingDays } from "../utils/dates.js";
import { getLatestLtpQuote, getTradeLtpDeltaDetails } from "./ltp-quotes.js";

export { computeSummaryMatrix };

/**
 * Pure trade calculator computing all metrics for /trade and /position-manager.
 * @param {import('./journal-storage.js').TradeRecord} trade
 * @param {Record<string, Record<string, number>|{ ltp: number }>} [ltpMap={}]
 * @param {Record<string, Record<string, number>|number>} [ltpOverrides={}]
 * @param {string} [refDate='2026-12-09']
 * @returns {Object}
 */
export function computeTradeMetrics(
  trade,
  ltpMap = {},
  ltpOverrides = {},
  refDate = todayISO(),
) {
  const entries = (trade.legs || []).filter((l) => l.side === "ENTRY");
  const exits = (trade.legs || []).filter((l) => l.side === "EXIT");
  const totalQty = entries.reduce((s, l) => s + Number(l.qty || 0), 0);
  const entryValue = entries.reduce(
    (s, l) => s + Number(l.price) * Number(l.qty),
    0,
  );
  const avgEntry = totalQty > 0 ? entryValue / totalQty : 0;

  const exitQty = exits.reduce((s, l) => s + Number(l.qty || 0), 0);
  const exitValue = exits.reduce(
    (s, l) => s + Number(l.price) * Number(l.qty),
    0,
  );
  const avgExit = exitQty > 0 ? exitValue / exitQty : null;

  const openQty = Math.max(0, totalQty - exitQty);
  const isClosed = openQty === 0 && totalQty > 0;
  const exitPct = totalQty > 0 ? (exitQty / totalQty) * 100 : 0;
  const openPct = Math.max(0, 100 - exitPct);

  const sortedEntries = [...entries].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  const sortedExits = [...exits].sort((a, b) => a.date.localeCompare(b.date));
  const entryDate = sortedEntries[0]?.date || "";
  const latestExitDate = sortedExits.length
    ? sortedExits[sortedExits.length - 1].date
    : null;
  const { days, tradingDays } = getDaysAndTradingDays(
    entryDate,
    isClosed && latestExitDate ? latestExitDate : refDate,
  );

  const initialSl = Number(trade.initialSl || 0);
  const currentSl = Number(trade.currentSl ?? initialSl);
  const slPct =
    avgEntry > 0 ? (Math.abs(avgEntry - initialSl) / avgEntry) * 100 : 0;
  const rpt = totalQty * Math.abs(avgEntry - initialSl);
  const charges = (trade.legs || []).reduce(
    (s, l) => s + Number(l.charges || 0),
    0,
  );

  const dir = trade.type === "Short" ? -1 : 1;
  const realisedGross =
    exitQty > 0 && avgExit !== null ? dir * (avgExit - avgEntry) * exitQty : 0;
  const netProfit = realisedGross - charges;
  const rr = rpt > 0 && exitQty > 0 ? netProfit / rpt : null;
  const tradeGainPct =
    avgExit !== null && avgEntry > 0
      ? ((dir * (avgExit - avgEntry)) / avgEntry) * 100
      : null;

  const importedQuote = getLatestLtpQuote(ltpMap[trade.symbol]);
  const overrideQuote = getLatestLtpQuote(ltpOverrides[trade.symbol]);
  const quote = importedQuote || { ltp: avgEntry, prevClose: avgEntry };
  const cmpSource = overrideQuote
    ? "override"
    : importedQuote
      ? "importedQuote"
      : "avgEntry";
  const cmpDate = overrideQuote?.date || importedQuote?.date || null;
  const cmp = Number(overrideQuote?.ltp ?? quote.ltp);
  const changePct =
    trade.type === "Short"
      ? cmp > 0
        ? ((avgEntry - cmp) / cmp) * 100
        : 0
      : avgEntry > 0
        ? ((cmp - avgEntry) / avgEntry) * 100
        : 0;
  const exposure = openQty * cmp;
  const rawSlDiff =
    trade.type === "Short" ? avgEntry - currentSl : currentSl - avgEntry;
  const openRisk = openQty > 0 ? rawSlDiff * openQty : 0;
  const openRiskR = rpt > 0 ? openRisk / rpt : 0;
  const unrealisedProfit = openQty > 0 ? dir * (cmp - avgEntry) * openQty : 0;
  const unrealisedR = rpt > 0 && openQty > 0 ? unrealisedProfit / rpt : 0;
  const oneR =
    trade.type === "Short"
      ? avgEntry - (initialSl - avgEntry)
      : avgEntry + (avgEntry - initialSl);
  const deltaDetails = getTradeLtpDeltaDetails(trade, ltpMap, ltpOverrides);

  let outcome = "open";
  if (isClosed) {
    if (Math.abs(rr || 0) <= 0.15) outcome = "breakeven";
    else outcome = netProfit > 0 ? "win" : "loss";
  } else if (exitQty > 0) {
    outcome = "partial";
  }

  return {
    ...trade,
    date: entryDate,
    quantity: totalQty,
    entry: avgEntry,
    sl: initialSl,
    currentSl,
    slPct,
    positionSize: entryValue,
    rpt,
    oneR,
    exitQty,
    openQty,
    exitPct,
    openPct,
    exitPrice: avgExit,
    latestExitDate,
    tradeGainPct,
    days,
    tradingDays,
    rr,
    charges,
    netProfit,
    cmp,
    cmpSource,
    cmpDate,
    changePct,
    deltaChanges: deltaDetails?.delta ?? null,
    deltaChangeDetails: deltaDetails,
    exposure,
    openRisk,
    openRiskR,
    unrealisedProfit,
    unrealisedR,
    isClosed,
    outcome,
    recentNote: trade.notes?.[0]?.text || "",
  };
}

/**
 * Filters computed trades by search query, quick filter preset, or tag.
 * @param {Array<Object>} trades
 * @param {{ search?: string, quickFilter?: string, tag?: string, includeArchived?: boolean }} filterState
 * @returns {Array<Object>}
 */
export function filterTrades(trades, filterState = {}) {
  const q = (filterState.search || "").trim().toLowerCase();
  const quick = filterState.quickFilter || "all";
  const tag = filterState.tag || "";

  return trades.filter((t) => {
    if (!filterState.includeArchived && t.archived) return false;
    if (q) {
      const hay = `${t.symbol} ${(t.tags || []).join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (tag && !(t.tags || []).includes(tag)) return false;
    if (quick === "long" && t.type !== "Long") return false;
    if (quick === "short" && t.type !== "Short") return false;
    if (quick === "open" && t.openQty <= 0) return false;
    if (quick === "closed" && !t.isClosed) return false;
    if (quick === "winning" && !(t.isClosed && t.netProfit > 0)) return false;
    if (quick === "losing" && !(t.isClosed && t.netProfit < 0)) return false;
    return true;
  });
}

/**
 * Applies multi-rule sorting to computed trades.
 * @param {Array<Object>} trades
 * @param {Array<{ column: string, dir: 'asc'|'desc' }>} sortRules
 * @returns {Array<Object>}
 */
export function sortTrades(trades, sortRules = []) {
  if (!sortRules.length) sortRules = [{ column: "date", dir: "asc" }];

  sortRules.push({ column: "sno", dir: "asc" }); // Always sort by serial number as last rule
  return [...trades].sort((a, b) => {
    for (const { column, dir } of sortRules) {
      const va = a[column];
      const vb = b[column];
      if (va === vb) continue;
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      const cmp =
        typeof va === "number" && typeof vb === "number"
          ? va - vb
          : String(va).localeCompare(String(vb));
      if (cmp !== 0) return dir === "asc" ? cmp : -cmp;
    }
    return 0;
  });
}

/**
 * Computes top KPI summary cards for /position-manager.
 * @param {Array<Object>} trades Computed trades
 * @param {string} [currentYear='2026']
 * @returns {Object}
 */
export function computePositionKPIs(trades, currentYear = "2026") {
  const openTrades = trades.filter((t) => t.openQty > 0 && !t.archived);
  const closedTrades = trades.filter((t) => t.isClosed && !t.archived);
  const exposure = openTrades.reduce((s, t) => s + t.exposure, 0);
  const openRisk = openTrades.reduce((s, t) => s + t.openRisk, 0);
  const openRiskR = openTrades.reduce((s, t) => s + t.openRiskR, 0);
  const unrealisedProfit = openTrades.reduce(
    (s, t) => s + t.unrealisedProfit,
    0,
  );
  const unrealisedR = openTrades.reduce((s, t) => s + t.unrealisedR, 0);

  const sortedClosed = [...closedTrades].sort((a, b) =>
    (b.latestExitDate || "").localeCompare(a.latestExitDate || ""),
  );
  const last10 = sortedClosed.slice(0, 10).reduce((s, t) => s + t.netProfit, 0);
  const thisYear = closedTrades
    .filter((t) => t.latestExitDate?.startsWith(currentYear))
    .reduce((s, t) => s + t.netProfit, 0);
  const allTime = closedTrades.reduce((s, t) => s + t.netProfit, 0);

  return {
    exposure,
    openRisk,
    openRiskR,
    unrealisedProfit,
    unrealisedR,
    last10,
    thisYear,
    allTime,
  };
}
