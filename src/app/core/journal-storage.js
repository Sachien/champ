import { createDefaultJournalDB } from "./journal-defaults.js";
import {
  TRADE_GRID_COLUMNS,
  PM_GRID_COLUMNS,
  compactPMTable,
} from "./columns-config.js";
import {
  migrateJournalDatabase,
  readStoredJournalJSON,
} from "./journal-migrations.js";
import { getIsCompactTable, loadLocalUISettings } from "./local-ui-settings.js";
export {
  createDefaultJournalDB,
  DEFAULT_TRADE_COLUMNS,
  DEFAULT_PM_COLUMNS,
} from "./journal-defaults.js";

const version = 12;
const keyPrefix = "champion_journal_db_v";
export const STORAGE_KEY = `${keyPrefix}${version}`;
export const BACKUP_STORAGE_KEY = `${STORAGE_KEY}_backups`;
export const LOCAL_UI_SETTINGS_KEY = `${STORAGE_KEY}_settings`;
export const LTP_CACHE_KEY = `${STORAGE_KEY}_ltp_cache`;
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
 * @property {'ENTRY'|'EXIT'|'ADJUSTMENT'} side
 * @property {string} date
 * @property {number} [price]
 * @property {number} [qty]
 * @property {number} charges
 * @property {number} [grossPnl]
 * @property {string} [description]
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
 * @property {string} future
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
 * @property {Record<string, Record<string, number>>} ltpOverrides
 * @property {Record<string, Record<string, number>>} ltpMap
 */

/**
 * @typedef {Object} JournalSettings
 * @property {string} marketApiBaseUrl
 * @property {string} ltpImportBaseUrl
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
    const raw = readStoredJournalJSON(keyPrefix, version);
    let parsed = JSON.parse(raw);
    let created = false;
    if (!parsed?.journals?.length) {
      parsed = createDefaultJournalDB();
      created = true;
    }

    const migrated = migrateJournalDatabase(parsed, STORAGE_KEY, version);
    if (created || migrated) saveJournalDB(parsed);
    return parsed;
  } catch {
    const fresh = createDefaultJournalDB();
    migrateJournalDatabase(fresh, STORAGE_KEY, version);
    return fresh;
  }
}

const columnCatalogs = {
  trade: TRADE_GRID_COLUMNS,
  positionManager: PM_GRID_COLUMNS,
};

export function getVisibleColumns(gridKey) {
  const hidden =
    gridKey === "positionManager" && getIsCompactTable()
      ? compactPMTable
      : loadLocalUISettings().hiddenColumns[gridKey] || [];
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
  migrateJournalDatabase(parsed, STORAGE_KEY, version);
  saveJournalDB(parsed);
  return parsed;
}

/**
 * Resets localStorage to the default seeded sample journal database.
 * @returns {JournalDatabase}
 */
export function resetJournalDB() {
  const fresh = createDefaultJournalDB();
  migrateJournalDatabase(fresh, STORAGE_KEY, version);
  saveJournalDB(fresh);
  return fresh;
}
