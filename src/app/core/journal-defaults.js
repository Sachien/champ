import { MOCK_TRADES, MOCK_LTP_MAP } from "./mock-data.js";
import { todayISO } from "./formatters.js";

export const DEFAULT_TRADE_COLUMNS = [
  "sno",
  "type",
  "segment",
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
  "date",
  "openRisk",
  "unrealisedProfit",
  "exposure",
  "openQty",
  "entry",
  "currentSl",
  "cmp",
  "deltaChanges",
  "netProfit",
  "tags",
  "recentNote",
];

/** Creates the seeded single-JSON journal database. */
export function createDefaultJournalDB() {
  const today = todayISO();
  return {
    version: 12,
    activeJournalId: "journal-user",
    settings: {
      marketApiBaseUrl: "",
      ltpImportBaseUrl: "",
    },
    journals: [
      {
        id: "journal-user",
        name: "User",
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
        ltpMap: Object.fromEntries(
          Object.entries(MOCK_LTP_MAP).map(([symbol, quote]) => [
            symbol,
            { [today]: quote.ltp },
          ]),
        ),
      },
    ],
  };
}
