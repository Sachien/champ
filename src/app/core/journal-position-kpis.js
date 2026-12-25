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
  const todaysChange = openTrades.reduce(
    (s, t) => s + (t.deltaChanges ?? 0),
    0,
  );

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
    todaysChange,
    last10,
    thisYear,
    allTime,
  };
}
