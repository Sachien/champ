import {
  loadJournalDB,
  saveJournalDB,
  importJournalJSON,
  resetJournalDB,
} from "./journal-storage.js";
import { getPreviousLtpMap, savePreviousLtpMap } from "./ltp-storage.js";
import { todayISO } from "./formatters.js";
import { TRADE_GRID_COLUMNS, PM_GRID_COLUMNS } from "./columns-config.js";

/**
 * @typedef {import('./journal-storage.js').JournalDatabase} JournalDatabase
 * @typedef {import('./journal-storage.js').JournalAccount} JournalAccount
 * @typedef {import('./journal-storage.js').TradeRecord} TradeRecord
 * @typedef {import('./journal-storage.js').TradeLeg} TradeLeg
 */

let state = loadJournalDB();
const listeners = new Set();

function notify() {
  saveJournalDB(state);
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
  setState((d) => {
    d.settings.theme =
      theme || (d.settings.theme === "dark" ? "light" : "dark");
  });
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

/** @param {string} tradeId @param {Omit<TradeLeg, 'id'>} leg */
export function addTradeLeg(tradeId, leg) {
  withJournal((j) => {
    const trade = j.trades.find((t) => t.id === tradeId);
    if (trade)
      trade.legs.push({
        ...leg,
        id: `leg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      });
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

/** @param {string} symbol @param {number} price */
export function setLtpOverride(symbol, price) {
  withJournal((j) => {
    const override = Number(price);
    j.ltpOverrides ||= {};
    if (override === 0) delete j.ltpOverrides[symbol];
    else j.ltpOverrides[symbol] = override;
  });
}

/** @param {Record<string, { ltp: number }>} ltpMap */
export function setLtpMap(ltpMap) {
  const journal = getActiveJournal();
  const today = todayISO();
  const previous = getPreviousLtpMap(journal.id);
  for (const [symbol, quote] of Object.entries(journal.ltpMap || {})) {
    if (!quote?.date || quote.date >= today) continue;
    if (!previous[symbol] || previous[symbol].date < quote.date)
      previous[symbol] = quote;
  }
  savePreviousLtpMap(journal.id, previous);
  withJournal((j) => {
    j.ltpMap = Object.fromEntries(
      Object.entries(ltpMap).map(([key, quote]) => [
        key.replace(/^NSE:/, ""),
        { ltp: Number(quote.ltp), date: today },
      ]),
    );
  });
}

/** Replaces local-only previous LTP quotes without changing the journal database. */
export function importPreviousLtpMap(ltpMap) {
  const journal = getActiveJournal();
  savePreviousLtpMap(journal.id, ltpMap);
  listeners.forEach((fn) => fn(state));
}

/** @param {'trade'|'positionManager'} gridKey @param {string[]} columns */
export function setVisibleColumns(gridKey, columns) {
  setState((d) => {
    const catalog = gridKey === "trade" ? TRADE_GRID_COLUMNS : PM_GRID_COLUMNS;
    d.settings.hiddenColumns ||= {};
    d.settings.hiddenColumns[gridKey] = catalog
      .map((column) => column.key)
      .filter((key) => !columns.includes(key));
  });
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
