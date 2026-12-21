import { MOCK_TRADES, MOCK_LTP_MAP } from "./mock-data.js";

export const DEFAULT_TRADE_COLUMNS = [
  "sno",
  "type",
  "timeframe",
  "date",
  "quantity",
  "entry",
  "sl",
  "slPct",
  "positionSize",
  "rpt",
  "exitPct",
  "exitPrice",
  "latestExitDate",
  "tradeGainPct",
  "days",
  "rr",
  "tags",
  "charges",
];

export const DEFAULT_PM_COLUMNS = [
  "sno",
  "type",
  "timeframe",
  "date",
  "days",
  "tradingDays",
  "openQty",
  "openPct",
  "entry",
  "rpt",
  "oneR",
  "sl",
  "slPct",
  "currentSl",
  "exposure",
  "openRisk",
  "openRiskR",
  "tags",
  "recentNote",
  "netProfit",
  "cmp",
  "changePct",
  "ltpChange",
  "ltpChangePct",
  "pnlSinceLtp",
  "ltpAge",
  "unrealisedProfit",
  "unrealisedR",
];

/** Creates the seeded single-JSON journal database. */
export function createDefaultJournalDB() {
  return {
    version: 4,
    activeJournalId: "journal-sachin",
    settings: {
      theme: "light",
      hiddenColumns: {
        trade: [],
        positionManager: [],
      },
    },
    journals: [
      {
        id: "journal-sachin",
        name: "Sachin",
        trades: structuredClone(MOCK_TRADES),
        tags: [
          "Breakout",
          "Pullback",
          "Leader",
          "Momentum",
          "PSU",
          "Breakdown",
          "Gap Up",
          "Earnings",
        ],
        adjustments: [
          {
            id: "adj-1",
            date: "2026-11-15",
            label: "DP & AMC Charges",
            amount: -450,
          },
          {
            id: "adj-2",
            date: "2026-10-12",
            label: "Dividend Credit",
            amount: 1850,
          },
        ],
        ltpOverrides: {},
        ltpMap: structuredClone(MOCK_LTP_MAP),
      },
    ],
  };
}
