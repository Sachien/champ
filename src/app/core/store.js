import {
  loadJournalDB,
  saveJournalDB,
  importJournalJSON,
  resetJournalDB,
} from "./journal-storage.js";
import { todayISO } from "./formatters.js";
import { normalizeLtpMapKeys } from "./journal-migrations.js";
import { TRADE_GRID_COLUMNS, PM_GRID_COLUMNS } from "./columns-config.js";
import {
  setIsCompactTable as saveCompactTableState,
  loadLocalUISettings,
  saveLocalHiddenColumns,
  saveLocalTheme,
} from "./local-ui-settings.js";

/**
 * @typedef {import('./journal-storage.js').JournalDatabase} JournalDatabase
 * @typedef {import('./journal-storage.js').JournalAccount} JournalAccount
 * @typedef {import('./journal-storage.js').TradeRecord} TradeRecord
 * @typedef {import('./journal-storage.js').TradeLeg} TradeLeg
 */

let state = loadJournalDB();
const listeners = new Set();

function notify(persist = true) {
  if (persist) saveJournalDB(state);
  listeners.forEach((fn) => fn(state));
}

/** @returns {JournalDatabase} */
export function getState() {
  return state;
}

/** @param {(draft: JournalDatabase) => JournalDatabase|void} updater */
export function setState(updater) {
  const draft = structuredClone(state);
  state = updater(draft) || draft;
  notify();
}

/**
 * @param {(state: JournalDatabase) => void} listener
 * @returns {() => void}
 */
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * @param {JournalDatabase} [db=state]
 * @returns {JournalAccount}
 */
export function getActiveJournal(db = state) {
  return db.journals.find((j) => j.id === db.activeJournalId) || db.journals[0];
}

const withJournal = (fn) =>
  setState((draft) => {
    fn(getActiveJournal(draft), draft);
  });

/** @param {'light'|'dark'} [theme] */
export function setTheme(theme) {
  const currentTheme = loadLocalUISettings().theme;
  const nextTheme = theme || (currentTheme === "dark" ? "light" : "dark");
  saveLocalTheme(nextTheme);
  notify(false);
}

export function setCompactTable(isCompactTable) {
  saveCompactTableState(isCompactTable);
  notify(false);
}

/** @param {string} journalId */
export function setActiveJournal(journalId) {
  setState((d) => {
    if (d.journals.some((j) => j.id === journalId))
      d.activeJournalId = journalId;
  });
}

/**
 * @param {Omit<TradeRecord, 'id'|'sno'>} tradeInput
 * @returns {string}
 */
export function addTrade(tradeInput) {
  const id = `t-${Date.now()}`;
  withJournal((j) => {
    const maxSno = j.trades.reduce((m, t) => Math.max(m, t.sno || 0), 0);
    j.trades.unshift({ ...tradeInput, id, sno: maxSno + 1 });
  });
  return id;
}

/** @param {string} tradeId @param {Partial<TradeRecord>} patch */
export function updateTrade(tradeId, patch) {
  withJournal((j) => {
    const trade = j.trades.find((t) => t.id === tradeId);
    if (trade) Object.assign(trade, patch);
  });
}
export const deleteTrade = (id) =>
  withJournal((j) => (j.trades = j.trades.filter((t) => t.id !== id)));
/** @param {string} tradeId @param {Omit<TradeLeg, 'id'>} leg @param {boolean} [clearFuture] */
export function addTradeLeg(tradeId, leg, clearFuture = false) {
  withJournal((j) => {
    const trade = j.trades.find((t) => t.id === tradeId);
    if (trade) {
      trade.legs.push({
        ...leg,
        id: `leg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      });
      if (clearFuture) delete trade.future;
    }
  });
}

/** @param {string} tradeId @param {string} legId */
export function deleteTradeLeg(tradeId, legId) {
  withJournal((j) => {
    const trade = j.trades.find((t) => t.id === tradeId);
    if (trade && trade.legs.length > 1)
      trade.legs = trade.legs.filter((l) => l.id !== legId);
  });
}

/** @param {string} tradeId @param {string} text */
export function addTradeNote(tradeId, text) {
  if (!text.trim()) return;
  withJournal((j) => {
    const trade = j.trades.find((t) => t.id === tradeId);
    if (trade)
      trade.notes.unshift({
        id: `n-${Date.now()}`,
        date: todayISO(),
        text: text.trim(),
      });
  });
}

/**
 * Updates today's dated manual override, retaining the latest earlier value.
 * Setting price to zero removes all dated overrides for the symbol.
 * @param {string} symbol
 * @param {number} price
 */
export function setLtpOverride(symbol, price) {
  withJournal((j) => {
    const override = Number(price);
    j.ltpOverrides ||= {};
    if (override === 0) delete j.ltpOverrides[symbol];
    else {
      const today = todayISO();
      const previous = Object.entries(j.ltpOverrides[symbol] || {})
        .filter(
          ([date, value]) => date < today && Number.isFinite(Number(value)),
        )
        .sort(([dateA], [dateB]) => dateB.localeCompare(dateA))[0];
      j.ltpOverrides[symbol] = {
        ...(previous ? { [previous[0]]: Number(previous[1]) } : {}),
        [today]: override,
      };
    }
  });
}

/** @param {Record<string, { ltp: number }>} ltpMap */
export function setLtpMap(ltpMap) {
  const today = todayISO();
  const yesterday = new Date(`${today}T00:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayISO = yesterday.toISOString().slice(0, 10);
  const imported = normalizeLtpMapKeys(ltpMap);
  withJournal((j) => {
    const current = normalizeLtpMapKeys(j.ltpMap);
    const next = {};
    const symbols = new Set([
      ...Object.keys(current),
      ...Object.keys(imported),
    ]);
    for (const symbol of symbols) {
      const prices = current[symbol] || {};
      const existing = Object.entries(prices)
        .filter(
          ([date, price]) =>
            /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Number(price)),
        )
        .sort(([dateA], [dateB]) => dateB.localeCompare(dateA));
      const quote = imported[symbol];
      if (quote) {
        const prior = existing.find(([date]) => date < today);
        next[symbol] = {
          ...(prior ? { [prior[0]]: Number(prior[1]) } : {}),
          [today]: Number(quote.ltp),
        };
      } else if (existing[0]?.[0] >= yesterdayISO) {
        next[symbol] = Object.fromEntries(existing.slice(0, 2));
      }
    }
    j.ltpMap = next;
  });
}

/** @param {'trade'|'positionManager'} gridKey @param {string[]} columns */
export function setVisibleColumns(gridKey, columns) {
  const catalog = gridKey === "trade" ? TRADE_GRID_COLUMNS : PM_GRID_COLUMNS;
  const hiddenColumns = {
    ...loadLocalUISettings().hiddenColumns,
    [gridKey]: catalog
      .map((column) => column.key)
      .filter((key) => !columns.includes(key)),
  };
  saveLocalHiddenColumns(hiddenColumns);
  notify(false);
}

/** @param {{ label: string, date: string, amount: number }} adj */
export function addAdjustment(adj) {
  withJournal((j) => {
    j.adjustments.unshift({
      id: `adj-${Date.now()}`,
      ...adj,
      amount: Number(adj.amount),
    });
  });
}

/** @param {string} adjId */
export function deleteAdjustment(adjId) {
  withJournal((j) => {
    j.adjustments = j.adjustments.filter((a) => a.id !== adjId);
  });
}

/** @param {string} jsonStr */
export function importDatabase(jsonStr) {
  state = importJournalJSON(jsonStr);
  notify();
}

/** Resets store database to default mock data. */
export function resetDatabase() {
  state = resetJournalDB();
  notify();
}
