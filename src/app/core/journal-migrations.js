import { todayISO } from "./formatters.js";
import { PM_GRID_COLUMNS } from "./columns-config.js";
import {
  BACKUP_STORAGE_KEY,
  LOCAL_UI_SETTINGS_KEY,
  LTP_CACHE_KEY,
} from "./journal-storage.js";

/** Finds the newest available stored journal JSON, including supported old keys. */
export function readStoredJournalJSON(keyPrefix, currentVersion) {
  for (
    let storedVersion = currentVersion;
    storedVersion >= 1;
    storedVersion--
  ) {
    const raw = localStorage.getItem(`${keyPrefix}${storedVersion}`);
    if (raw) return raw;
  }
  return null;
}

/** Removes the legacy exchange prefix from LTP map keys. */
export function normalizeLtpMapKeys(ltpMap) {
  return Object.fromEntries(
    Object.entries(ltpMap || {}).map(([key, quote]) => [
      key.replace(/^NSE:/, ""),
      quote,
    ]),
  );
}

/** Preserved v4 migration: normalizes legacy LTP keys and quote fields. */
function migrateLtpMaps(database) {
  let changed = false;
  for (const journal of database.journals || []) {
    if (Object.keys(journal.ltpMap || {}).some((key) => key.startsWith("NSE:")))
      changed = true;
    journal.ltpMap = Object.fromEntries(
      Object.entries(normalizeLtpMapKeys(journal.ltpMap)).map(
        ([symbol, quote]) => {
          if (!quote?.date || quote?.symbol !== undefined) changed = true;
          return [
            symbol,
            {
              ltp: Number(quote?.ltp),
              date: quote?.date || todayISO(),
            },
          ];
        },
      ),
    );
  }
  return changed;
}

/** v5-to-v6 migration: converts `{ ltp, date }` to a two-date price map. */
function migrateLtpHistory(database) {
  let changed = false;
  for (const journal of database.journals || []) {
    const nextMap = {};
    for (const [symbol, quote] of Object.entries(journal.ltpMap || {})) {
      if (Number.isFinite(Number(quote?.ltp))) {
        const date = quote.date || todayISO();
        nextMap[symbol] = { [date]: Number(quote.ltp) };
      } else if (quote && typeof quote === "object") {
        const prices = Object.entries(quote)
          .filter(
            ([date, price]) =>
              /^\d{4}-\d{2}-\d{2}$/.test(date) &&
              Number.isFinite(Number(price)),
          )
          .sort(([dateA], [dateB]) => dateB.localeCompare(dateA))
          .slice(0, 2);
        if (prices.length) nextMap[symbol] = Object.fromEntries(prices);
      }
    }
    if (JSON.stringify(journal.ltpMap || {}) !== JSON.stringify(nextMap))
      changed = true;
    journal.ltpMap = nextMap;
  }
  return changed;
}

/** v6-to-v7 migration: converts flat LTP overrides to a dated price map. */
function migrateLtpOverrideHistory(database) {
  let changed = false;
  for (const journal of database.journals || []) {
    const oldOverrides = journal.ltpOverrides || {};
    const nextOverrides = {};
    for (const [symbol, override] of Object.entries(oldOverrides)) {
      if (override !== null && Number.isFinite(Number(override))) {
        nextOverrides[symbol] = {
          [todayISO()]: Number(override),
        };
      } else if (override && typeof override === "object") {
        const prices = Object.entries(override)
          .filter(
            ([date, price]) =>
              /^\d{4}-\d{2}-\d{2}$/.test(date) &&
              price !== null &&
              Number.isFinite(Number(price)),
          )
          .sort(([dateA], [dateB]) => dateB.localeCompare(dateA))
          .slice(0, 2);
        if (prices.length) nextOverrides[symbol] = Object.fromEntries(prices);
      }
    }
    if (JSON.stringify(oldOverrides) !== JSON.stringify(nextOverrides))
      changed = true;
    journal.ltpOverrides = nextOverrides;
  }
  return changed;
}

/** v7-to-v8 migration: ensures settings.marketApiBaseUrl exists as a string. */
function migrateMarketApiBaseUrl(database) {
  database.settings ||= {};
  if (typeof database.settings.marketApiBaseUrl === "string") return false;
  database.settings.marketApiBaseUrl = "";
  return true;
}

/** v8-to-v9 migration: ensures settings.ltpImportBaseUrl exists as a string. */
function migrateLtpImportBaseUrl(database) {
  database.settings ||= {};
  if (typeof database.settings.ltpImportBaseUrl === "string") return false;
  database.settings.ltpImportBaseUrl = "";
  return true;
}

/** v9-to-v10 migration: moves browser-local settings out of the journal database. */
function migrateLocalUISettings(database) {
  const settings = (database.settings ||= {});
  const hasLegacySettings =
    Object.hasOwn(settings, "theme") ||
    Object.hasOwn(settings, "hiddenColumns");

  if (hasLegacySettings) {
    const localSettings = {};
    if (Object.hasOwn(settings, "theme")) localSettings.theme = settings.theme;
    if (Object.hasOwn(settings, "hiddenColumns"))
      localSettings.hiddenColumns = settings.hiddenColumns;
    localStorage.setItem(LOCAL_UI_SETTINGS_KEY, JSON.stringify(localSettings));
  }

  delete settings.theme;
  delete settings.hiddenColumns;
  return hasLegacySettings;
}

function copyVersionedLocalStorageValue(previousKey, currentKey) {
  if (localStorage.getItem(currentKey) !== null) return false;
  const previousValue = localStorage.getItem(previousKey);
  if (previousValue === null) return false;
  localStorage.setItem(currentKey, previousValue);
  return true;
}

/** v10-to-v11 migration: preserves versioned browser-local settings and backups. */
function migrateVersionedLocalStorageKeys() {
  const settingsCopied = copyVersionedLocalStorageValue(
    "champion_journal_db_v10_settings",
    LOCAL_UI_SETTINGS_KEY,
  );
  const backupsCopied = copyVersionedLocalStorageValue(
    "champion_journal_db_v10_backups",
    BACKUP_STORAGE_KEY,
  );
  return settingsCopied || backupsCopied;
}

/** v10-to-v11 migration: classifies legacy flat API quotes as cash quotes. */
function migrateMarketLtpCache() {
  const previousKey = "champion_journal_db_v10_ltp_cache";
  if (localStorage.getItem(LTP_CACHE_KEY) !== null) return false;
  const previousValue = localStorage.getItem(previousKey);
  if (previousValue === null) return false;

  let previousCache;
  try {
    previousCache = JSON.parse(previousValue);
  } catch (error) {
    console.warn("Invalid saved market LTP cache during migration:", error);
    return false;
  }
  if (
    !previousCache ||
    typeof previousCache !== "object" ||
    !previousCache.ltpMap ||
    typeof previousCache.ltpMap !== "object"
  ) {
    return false;
  }

  const ltpMap = Object.fromEntries(
    Object.entries(previousCache.ltpMap).map(([symbol, quote]) => [
      symbol,
      quote?.cash || quote?.futures
        ? { cash: quote.cash || {}, futures: quote.futures || {} }
        : { cash: quote || {}, futures: {} },
    ]),
  );
  localStorage.setItem(
    LTP_CACHE_KEY,
    JSON.stringify({ ...previousCache, ltpMap }),
  );
  return true;
}

/** v10-to-v11 migration: moves legacy API quotes into the instrument-aware cache. */
function migrateVersion10To11() {
  const localStorageChanged = migrateVersionedLocalStorageKeys();
  const cacheChanged = migrateMarketLtpCache();
  return localStorageChanged || cacheChanged;
}

/** v11-to-v12 migration: carries forward local keys and prunes retired PM column keys. */
function migrateVersion11To12() {
  const backupsCopied = copyVersionedLocalStorageValue(
    "champion_journal_db_v11_backups",
    BACKUP_STORAGE_KEY,
  );
  const cacheCopied = copyVersionedLocalStorageValue(
    "champion_journal_db_v11_ltp_cache",
    LTP_CACHE_KEY,
  );
  const settingsCopied = copyVersionedLocalStorageValue(
    "champion_journal_db_v11_settings",
    LOCAL_UI_SETTINGS_KEY,
  );
  let columnsCleaned = false;
  try {
    const raw = localStorage.getItem(LOCAL_UI_SETTINGS_KEY);
    if (raw) {
      const settings = JSON.parse(raw);
      const pmHidden = settings?.hiddenColumns?.positionManager;
      if (Array.isArray(pmHidden)) {
        const valid = new Set(PM_GRID_COLUMNS.map((c) => c.key));
        const next = pmHidden.filter((key) => valid.has(key));
        if (next.length !== pmHidden.length) {
          settings.hiddenColumns.positionManager = next;
          localStorage.setItem(LOCAL_UI_SETTINGS_KEY, JSON.stringify(settings));
          columnsCleaned = true;
        }
      }
    }
  } catch (error) {
    console.warn("Invalid saved local settings during v12 migration:", error);
  }
  return backupsCopied || cacheCopied || settingsCopied || columnsCleaned;
}

/** Removes the local storage key used by the retired previous-LTP feature. */
function removeRetiredPreviousLtpStorage(storageKey) {
  try {
    localStorage.removeItem(`${storageKey}_previous_ltps`);
  } catch {
    // Ignore unavailable legacy storage.
  }
}

/** Runs every intervening migration in order, including skipped-version upgrades. */
export function migrateJournalDatabase(database, storageKey, currentVersion) {
  let sourceVersion = Number(database.version || 0);
  let changed = sourceVersion < currentVersion;
  const migrations = {
    5: migrateLtpMaps,
    6: migrateLtpHistory,
    7: migrateLtpOverrideHistory,
    8: migrateMarketApiBaseUrl,
    9: migrateLtpImportBaseUrl,
    10: migrateLocalUISettings,
    11: migrateVersion10To11,
    12: migrateVersion11To12,
  };
  while (sourceVersion < currentVersion) {
    sourceVersion += 1;
    const migrate = migrations[sourceVersion];
    if (migrate) changed = migrate(database) || changed;
  }
  removeRetiredPreviousLtpStorage(storageKey);
  return changed;
}
