import { MOCK_TRADES, MOCK_LTP_MAP } from "./mock-data.js";

export const STORAGE_KEY = "champion_journal_db_v1";

/**
 * @typedef {Object} TradeLeg
 * @property {string} id
 * @property {'ENTRY'|'EXIT'} side
 * @property {string} date
 * @property {number} price
 * @property {number} qty
 * @property {number} charges
 */

/**
 * @typedef {Object} TradeNote
 * @property {string} id
 * @property {string} date
 * @property {string} text
 */

/**
 * @typedef {Object} TradeRecord
 * @property {string} id
 * @property {number} sno
 * @property {string} symbol
 * @property {string} name
 * @property {string} exchange
 * @property {'Long'|'Short'} type
 * @property {'Daily'|'Weekly'} timeframe
 * @property {number} initialSl
 * @property {number} currentSl
 * @property {string[]} tags
 * @property {TradeNote[]} notes
 * @property {boolean} archived
 * @property {TradeLeg[]} legs
 */

/**
 * @typedef {Object} AdjustmentEntry
 * @property {string} id
 * @property {string} date
 * @property {string} label
 * @property {number} amount
 */

/**
 * @typedef {Object} SavedFilter
 * @property {string} id
 * @property {string} name
 * @property {Object} criteria
 */

/**
 * @typedef {Object} JournalAccount
 * @property {string} id
 * @property {string} name
 * @property {number} accountCapital
 * @property {TradeRecord[]} trades
 * @property {string[]} tags
 * @property {SavedFilter[]} savedFilters
 * @property {AdjustmentEntry[]} adjustments
 * @property {Record<string, number>} ltpOverrides
 * @property {Record<string, { symbol: string, exchange: string, ltp: number, date: string }>} ltpMap
 */

/**
 * @typedef {Object} JournalSettings
 * @property {'light'|'dark'} theme
 * @property {Record<string, string[]>} visibleColumns
 */

/**
 * @typedef {Object} JournalDatabase
 * @property {number} version
 * @property {string} activeJournalId
 * @property {JournalSettings} settings
 * @property {JournalAccount[]} journals
 */

export const DEFAULT_TRADE_COLUMNS = [
  "exchange",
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
  "exchange",
  "type",
  "timeframe",
  "date",
  "days",
  "tradingDays",
  "openQty",
  "openPct",
  "entry",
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
  "unrealisedProfit",
  "unrealisedR",
];

function removeSectorIndustry(db) {
  let changed = false;
  db.journals.forEach((journal) => {
    (journal.trades || []).forEach((trade) => {
      if (Object.hasOwn(trade, "sector")) {
        delete trade.sector;
        changed = true;
      }
      if (Object.hasOwn(trade, "industry")) {
        delete trade.industry;
        changed = true;
      }
    });
  });
  Object.values(db.settings?.visibleColumns || {}).forEach((columns) => {
    if (!Array.isArray(columns)) return;
    const filtered = columns.filter(
      (column) => column !== "sector" && column !== "industry",
    );
    if (filtered.length !== columns.length) {
      columns.splice(0, columns.length, ...filtered);
      changed = true;
    }
  });
  return changed;
}

/**
 * Creates a fresh default single-JSON database seeded with offline mock trades.
 * @returns {JournalDatabase}
 */
export function createDefaultJournalDB() {
  return {
    version: 1,
    activeJournalId: "journal-sachin",
    settings: {
      theme: "light",
      visibleColumns: {
        trade: [...DEFAULT_TRADE_COLUMNS],
        positionManager: [...DEFAULT_PM_COLUMNS],
      },
    },
    journals: [
      {
        id: "journal-sachin",
        name: "Sachin",
        accountCapital: 2500000,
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
        savedFilters: [
          { id: "f-may", name: "Q4 Breakouts", criteria: { tag: "Breakout" } },
          { id: "f-bhel", name: "PSU Focus", criteria: { tag: "PSU" } },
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

/**
 * Loads the single JSON journal object from localStorage, falling back to defaults.
 * @returns {JournalDatabase}
 */
export function loadJournalDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultJournalDB();
      saveJournalDB(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Array.isArray(parsed.journals) ||
      parsed.journals.length === 0
    ) {
      return createDefaultJournalDB();
    }
    if (removeSectorIndustry(parsed)) saveJournalDB(parsed);
    return parsed;
  } catch {
    return createDefaultJournalDB();
  }
}

/**
 * Persists the single unified JSON journal database to localStorage.
 * @param {JournalDatabase} db
 */
export function saveJournalDB(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

/**
 * Serializes the entire user journal database as a formatted JSON string for backup/sync.
 * @returns {string}
 */
export function exportJournalJSON() {
  return JSON.stringify(loadJournalDB(), null, 2);
}

/**
 * Validates and imports a unified JSON journal payload into localStorage.
 * @param {string} jsonString
 * @returns {JournalDatabase}
 */
export function importJournalJSON(jsonString) {
  const parsed = JSON.parse(jsonString);
  if (
    !parsed ||
    typeof parsed !== "object" ||
    !Array.isArray(parsed.journals)
  ) {
    throw new Error(
      "Invalid Champion Journal JSON schema: missing journals array.",
    );
  }
  removeSectorIndustry(parsed);
  saveJournalDB(parsed);
  return parsed;
}

/**
 * Resets localStorage to the default seeded sample journal database.
 * @returns {JournalDatabase}
 */
export function resetJournalDB() {
  const fresh = createDefaultJournalDB();
  saveJournalDB(fresh);
  return fresh;
}
