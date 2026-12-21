import { STORAGE_KEY } from "./journal-storage.js";

const PREVIOUS_LTP_STORAGE_KEY = `${STORAGE_KEY}_previous_ltps`;

/** Returns this journal's local-only latest pre-today quotes. */
export function getPreviousLtpMap(journalId) {
  try {
    const maps = JSON.parse(
      localStorage.getItem(PREVIOUS_LTP_STORAGE_KEY) || "{}",
    );
    const map = maps[journalId] || {};
    return Object.fromEntries(
      Object.entries(map).map(([symbol, quote]) => [
        symbol.replace(/^NSE:/, ""),
        quote,
      ]),
    );
  } catch {
    return {};
  }
}

/** Saves a journal's local-only latest pre-today quotes. */
export function savePreviousLtpMap(journalId, ltpMap) {
  let maps;
  try {
    maps = JSON.parse(localStorage.getItem(PREVIOUS_LTP_STORAGE_KEY) || "{}");
  } catch {
    maps = {};
  }
  if (!maps || typeof maps !== "object" || Array.isArray(maps)) maps = {};
  maps[journalId] = ltpMap;
  localStorage.setItem(PREVIOUS_LTP_STORAGE_KEY, JSON.stringify(maps));
}
