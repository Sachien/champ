import { PM_GRID_COLUMNS, TRADE_GRID_COLUMNS } from "./columns-config.js";
import { LOCAL_UI_SETTINGS_KEY } from "./journal-storage.js";

const columnCatalogs = {
  trade: TRADE_GRID_COLUMNS,
  positionManager: PM_GRID_COLUMNS,
};

export function getIsCompactTable() {
  return loadLocalUISettings().isCompactTable;
}

export function setIsCompactTable(value) {
  localStorage.setItem(
    LOCAL_UI_SETTINGS_KEY,
    JSON.stringify({
      ...loadLocalUISettings(),
      isCompactTable: Boolean(value),
    }),
  );
}

function normalizeHiddenColumns(hiddenColumns = {}) {
  return Object.fromEntries(
    Object.entries(columnCatalogs).map(([gridKey, catalog]) => {
      const hidden = Array.isArray(hiddenColumns[gridKey])
        ? hiddenColumns[gridKey]
        : [];
      const validKeys = new Set(catalog.map((column) => column.key));
      return [gridKey, hidden.filter((key) => validKeys.has(key))];
    }),
  );
}

export function loadLocalUISettings() {
  const storedSettings = localStorage.getItem(LOCAL_UI_SETTINGS_KEY);
  let parsed = {};
  if (storedSettings) {
    try {
      parsed = JSON.parse(storedSettings) || {};
    } catch (error) {
      console.warn("Invalid saved local settings:", error);
    }
  }

  return {
    theme: parsed.theme === "dark" ? "dark" : "light",
    hiddenColumns: normalizeHiddenColumns(parsed.hiddenColumns),
    isCompactTable: parsed.isCompactTable === true,
  };
}

export function saveLocalTheme(theme) {
  localStorage.setItem(
    LOCAL_UI_SETTINGS_KEY,
    JSON.stringify({ ...loadLocalUISettings(), theme }),
  );
}

export function saveLocalHiddenColumns(hiddenColumns) {
  localStorage.setItem(
    LOCAL_UI_SETTINGS_KEY,
    JSON.stringify({
      ...loadLocalUISettings(),
      hiddenColumns: normalizeHiddenColumns(hiddenColumns),
    }),
  );
}
