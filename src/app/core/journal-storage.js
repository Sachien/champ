import { createDefaultJournalDB } from "./journal-defaults.js";
import { TRADE_GRID_COLUMNS, PM_GRID_COLUMNS } from "./columns-config.js";
export {
  createDefaultJournalDB,
  DEFAULT_TRADE_COLUMNS,
  DEFAULT_PM_COLUMNS,
} from "./journal-defaults.js";

const version = 4;
const keyPrefix = "champion_journal_db_v";
export const STORAGE_KEY = `${keyPrefix}${version}`;
export const BACKUP_STORAGE_KEY = `${STORAGE_KEY}_backups`;
let backupCooldownTimer = null;

function saveBackupThrottled() {
  if (backupCooldownTimer !== null) return;
  saveBackup();
  backupCooldownTimer = setTimeout(() => {
    backupCooldownTimer = null;
  }, 1000);
}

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
 * @typedef {Object} JournalAccount
 * @property {string} id
 * @property {string} name
 * @property {TradeRecord[]} trades
 * @property {string[]} tags
 * @property {AdjustmentEntry[]} adjustments
 * @property {Record<string, number>} ltpOverrides
 * @property {Record<string, { ltp: number, date: string }>} ltpMap
 */

/**
 * @typedef {Object} JournalSettings
 * @property {'light'|'dark'} theme
 * @property {Record<string, string[]>} hiddenColumns
 */

/**
 * @typedef {Object} JournalDatabase
 * @property {number} version
 * @property {string} lastSavedAt
 * @property {string} activeJournalId
 * @property {JournalSettings} settings
 * @property {JournalAccount[]} journals
 */

/**
 * Loads the single JSON journal object from localStorage, falling back to defaults.
 * @returns {JournalDatabase}
 */
export function loadJournalDB() {
  try {
    let raw = null;
    for (let storedVersion = version; storedVersion >= 1; storedVersion--) {
      raw = localStorage.getItem(`${keyPrefix}${storedVersion}`);
      if (raw) break;
    }

    let parsed = JSON.parse(raw);
    if (!parsed?.journals?.length) {
      parsed = createDefaultJournalDB();
      saveJournalDB(parsed);
    }

    if (normalizeLtpMaps(parsed)) saveJournalDB(parsed);
    return parsed;
  } catch {
    return createDefaultJournalDB();
  }
}

function normalizeLtpMaps(db) {
  let changed = false;
  for (const journal of db.journals || []) {
    journal.ltpMap = Object.fromEntries(
      Object.entries(journal.ltpMap || {}).map(([key, quote]) => {
        const symbol = key.replace(/^NSE:/, "");
        if (symbol !== key || !quote?.date || quote?.symbol !== undefined)
          changed = true;
        return [
          symbol,
          {
            ltp: Number(quote?.ltp),
            date: quote?.date || new Date().toISOString().slice(0, 10),
          },
        ];
      }),
    );
  }
  return changed;
}

const columnCatalogs = {
  trade: TRADE_GRID_COLUMNS,
  positionManager: PM_GRID_COLUMNS,
};

export function getVisibleColumns(settings, gridKey) {
  const hidden = settings?.hiddenColumns?.[gridKey] || [];
  return columnCatalogs[gridKey]
    .map((column) => column.key)
    .filter((key) => !hidden.includes(key));
}

/**
 * Persists the single unified JSON journal database to localStorage.
 * @param {JournalDatabase} db
 */
export function saveJournalDB(db) {
  db.version = version;
  db.lastSavedAt = new Date().toLocaleString();
  saveBackupThrottled();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

/** Keeps the 25 most recent valid databases saved through saveJournalDB(). */
export function saveBackup() {
  try {
    const currentDB = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (
      !currentDB ||
      typeof currentDB !== "object" ||
      !Array.isArray(currentDB.journals)
    )
      return;

    const stored = JSON.parse(localStorage.getItem(BACKUP_STORAGE_KEY) || "[]");
    const backups = Array.isArray(stored) ? stored : [];
    backups.push(structuredClone(currentDB));
    localStorage.setItem(
      BACKUP_STORAGE_KEY,
      JSON.stringify(backups.slice(-25)),
    );
  } catch {
    // Ignore invalid snapshots and allow the primary save to continue.
  }
}

/**
 * Serializes the entire user journal database as a formatted JSON string for backup/sync.
 * @returns {string}
 */
export function exportJournalJSON() {
  return JSON.stringify(loadJournalDB(), null, 2);
}

/** Returns all saved backups as a formatted JSON array, or null when none exist. */
export function exportBackupsJSON() {
  try {
    const backups = JSON.parse(
      localStorage.getItem(BACKUP_STORAGE_KEY) || "[]",
    );
    return Array.isArray(backups) && backups.length
      ? JSON.stringify(backups, null, 2)
      : null;
  } catch {
    return null;
  }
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
  normalizeLtpMaps(parsed);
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
