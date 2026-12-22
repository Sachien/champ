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

/** Normalizes legacy LTP keys and quote fields. */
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
              date: quote?.date || new Date().toISOString().slice(0, 10),
            },
          ];
        },
      ),
    );
  }
  return changed;
}

/** Removes the local storage key used by the retired previous-LTP feature. */
function removeRetiredPreviousLtpStorage(storageKey) {
  try {
    localStorage.removeItem(`${storageKey}_previous_ltps`);
  } catch {
    // Ignore unavailable legacy storage.
  }
}

/** Calls the supported migrations; retired migration functions can be removed here. */
export function migrateJournalDatabase(database, storageKey) {
  const changed = migrateLtpMaps(database);
  removeRetiredPreviousLtpStorage(storageKey);
  return changed;
}
