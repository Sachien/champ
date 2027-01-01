/**
 * Period matrix aggregation for the /summary page across Monthly, Quarterly, and Yearly buckets.
 */

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function buildPeriods(granularity, trades, adjustments) {
  const periods = new Map();
  const addDate = (date) => {
    const match = /^(\d{4})-(\d{2})-/.exec(String(date || ""));
    if (!match) return;
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (month < 1 || month > 12) return;

    let key;
    let label;
    let matchesPeriod;
    if (granularity === "Yearly") {
      key = `${year}`;
      label = key;
      matchesPeriod = (iso) => iso?.startsWith(`${year}-`);
    } else if (granularity === "Quarterly") {
      const quarter = Math.ceil(month / 3);
      key = `${year}-Q${quarter}`;
      label = `Q${quarter} ${year}`;
      matchesPeriod = (iso) => {
        if (typeof iso !== "string" || !iso.startsWith(`${year}-`))
          return false;
        const isoMonth = Number(iso.slice(5, 7));
        return isoMonth >= (quarter - 1) * 3 + 1 && isoMonth <= quarter * 3;
      };
    } else {
      const prefix = `${year}-${String(month).padStart(2, "0")}`;
      key = prefix;
      label = `${MONTH_SHORT[month - 1]} ${year}`;
      matchesPeriod = (iso) => iso?.startsWith(prefix);
    }

    if (!periods.has(key))
      periods.set(key, { key, label, match: matchesPeriod });
  };

  for (const trade of trades) {
    addDate(trade.date);
    addDate(trade.latestExitDate);
    for (const leg of trade.legs || []) addDate(leg.date);
  }
  for (const adjustment of adjustments) addDate(adjustment.date);

  return [...periods.values()].sort((a, b) => b.key.localeCompare(a.key));
}

const avg = (arr, fn) =>
  arr.length ? arr.reduce((s, x) => s + fn(x), 0) / arr.length : 0;
const sum = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0);

/**
 * Computes the 5-section Summary matrix across periods.
 * @param {Array<Object>} trades Computed trade metrics
 * @param {Array<{ date: string, amount: number }>} adjustments
 * @param {'Monthly'|'Quarterly'|'Yearly'} [granularity='Monthly']
 * @param {Array<Object>} [periodTrades=trades] Trades used to discover periods
 * @returns {{ periods: Array<{ key: string, label: string }>, sections: Array<Object> }}
 */
export function computeSummaryMatrix(
  trades,
  adjustments = [],
  granularity = "Monthly",
  periodTrades = trades,
) {
  const periods = buildPeriods(granularity, periodTrades, adjustments);
  const byPeriod = {};

  for (const p of periods) {
    const entered = trades.filter((t) => p.match(t.date));
    const closed = trades.filter((t) => t.isClosed && p.match(t.date));
    const closedByExit = trades.filter(
      (t) => t.isClosed && p.match(t.latestExitDate),
    );
    const openTillDate = entered.filter((t) => t.openQty > 0);
    const winners = closed.filter((t) => t.outcome === "win");
    const losers = closed.filter((t) => t.outcome === "loss");
    const breakeven = closed.filter((t) => t.outcome === "breakeven");
    const decided = winners.length + losers.length;
    const winRate = decided ? (winners.length / decided) * 100 : 0;

    const avgRLoss = avg(losers, (t) => t.rr || 0);
    const avgRGain = avg(winners, (t) => t.rr || 0);
    const arrR = avgRLoss ? Math.abs(avgRGain / avgRLoss) : 0;
    const avgRBe = avg(breakeven, (t) => t.rr || 0);
    const expR = decided
      ? (winRate / 100) * avgRGain + (1 - winRate / 100) * avgRLoss
      : 0;
    const totalR = sum(closed, (t) => t.rr || 0);

    const avgLossAmt = avg(losers, (t) => t.netProfit);
    const avgGainAmt = avg(winners, (t) => t.netProfit);
    const arrAmt = avgLossAmt ? Math.abs(avgGainAmt / avgLossAmt) : 0;
    const avgBeAmt = avg(breakeven, (t) => t.netProfit);
    const avgRpt = avg(entered, (t) => t.rpt);
    const expAmt = decided
      ? (winRate / 100) * avgGainAmt + (1 - winRate / 100) * avgLossAmt
      : 0;
    const expAmtInR = avgRpt ? expAmt / avgRpt : 0;

    const adjSum = sum(
      adjustments.filter((a) => p.match(a.date)),
      (a) => a.amount,
    );
    byPeriod[p.key] = {
      entered: entered.length,
      openTillDate: openTillDate.length,
      closed: closed.length,
      breakeven: breakeven.length,
      decided,
      winners: winners.length,
      losers: losers.length,
      winRate,
      avgRLoss,
      avgRGain,
      arrR,
      avgRBe,
      expR,
      totalR,
      avgLossAmt,
      avgGainAmt,
      arrAmt,
      avgBeAmt,
      avgRpt,
      expAmt,
      expAmtInR,
      profitEntry: sum(entered, (t) => t.netProfit),
      profitClose: sum(closedByExit, (t) => t.netProfit),
      totalRClose: sum(closedByExit, (t) => t.rr || 0),
      adjustments: adjSum,
      moveWinners: avg(winners, (t) => t.tradeGainPct || 0),
      moveLosers: avg(losers, (t) => t.tradeGainPct || 0),
      holdWinners: avg(winners, (t) => t.days),
      holdLosers: avg(losers, (t) => t.days),
      holdAll: avg(closed, (t) => t.days),
      charges: sum(entered, (t) => t.charges),
    };
  }

  const row = (id, label, fmt, opts = {}) => ({
    id,
    label,
    fmt,
    ...opts,
    values: Object.fromEntries(
      periods.map((p) => [p.key, byPeriod[p.key][id]]),
    ),
  });

  return {
    periods,
    sections: [
      {
        id: "counts",
        title: "Trade Count",
        tone: "gray",
        rows: [
          row("entered", "Trades Entered", "int"),
          row("openTillDate", "Open Till Date", "int"),
          row("closed", "Trades Closed", "int"),
          row("breakeven", "Breakeven", "int", { textTone: "blue" }),
          row("decided", "Winners + Losers", "int"),
          row("winners", "Winners", "int", { textTone: "green" }),
          row("losers", "Losers", "int", { textTone: "red" }),
          row("winRate", "Win Rate", "pct1", { bold: true }),
        ],
      },
      {
        id: "rExpectancy",
        title: "R Based Expectancy",
        tone: "blue",
        rows: [
          row("avgRLoss", "Avg R Loss (Losers)", "r"),
          row("avgRGain", "Avg R Gain (Winners)", "r"),
          row("arrR", "ARR", "num2"),
          row("avgRBe", "Avg R Loss (BE)", "r"),
          row("expR", "Expectancy", "r", { bold: true }),
          row("totalR", "Total R Gained", "r", { bold: true }),
        ],
      },
      {
        id: "amtExpectancy",
        title: "Amount Based Expectancy",
        tone: "blue",
        rows: [
          row("avgLossAmt", "Avg Loss (Losers)", "inr"),
          row("avgGainAmt", "Avg Gain (Winners)", "inr"),
          row("arrAmt", "ARR", "num2"),
          row("avgBeAmt", "Avg Loss (BE)", "inr"),
          row("avgRpt", "Avg Risk Per Trade", "inr"),
          row("expAmt", "Expectancy", "inr", { bold: true }),
          row("expAmtInR", "Expectancy (in R)", "r"),
          row("profitEntry", "Total R Gained (Net ₹)", "inr", { bold: true }),
        ],
      },
      {
        id: "pnl",
        title: "P&L & Adjustments",
        tone: "gray",
        rows: [
          row("profitEntry", "Total Profit (By Entry Date)", "inr", {
            pnl: true,
          }),
          row("profitClose", "Total Profit (By Close Date)", "inr", {
            pnl: true,
            bold: true,
          }),
          row("totalRClose", "Total R Gained (By Close Date)", "r", {
            pnl: true,
          }),
          row("adjustments", "Adjustments", "inr", { action: "adjustments" }),
        ],
      },
      {
        id: "execution",
        title: "Trade Execution & Costs",
        tone: "orange",
        rows: [
          row("moveWinners", "Avg Trade Move % (Winners)", "pct2"),
          row("moveLosers", "Avg Trade Move % (Losers)", "pct2"),
          row("holdWinners", "Avg Holding Period (Winners)", "num1"),
          row("holdLosers", "Avg Holding Period (Losers)", "num1"),
          row("holdAll", "Avg Holding Period (All)", "num1"),
          row("charges", "Charges", "inr"),
        ],
      },
    ],
  };
}
