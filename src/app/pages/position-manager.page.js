/**
 * Controller for position-manager.html (/position-manager live open risk & unrealised P&L).
 */
import "../components/app-stat-card.js";
import "../components/app-trade-table.js";
import { wireSharedShell } from "./shared-shell.js";
import {
  getState,
  getActiveJournal,
  subscribe,
  setCompactTable,
  updateTrade,
  setLtpOverride,
} from "../core/store.js";
import { fetchLTPs } from "../core/market-api.js";
import { showNotification } from "../utils/notifications.js";
import {
  computeTradeMetrics,
  computePositionKPIs,
  filterTrades,
  sortTrades,
} from "../core/journal-engine.js";
import {
  DEFAULT_PM_COLUMNS,
  getVisibleColumns,
} from "../core/journal-storage.js";
import { PM_GRID_COLUMNS } from "../core/columns-config.js";
import { getIsCompactTable } from "../core/local-ui-settings.js";

let ltpMemoryCache = {
  marketApiUrl: "",
  apiLtpMap: null,
  ltpStatus: "",
};

export function mountPage() {
  const statCard = document.querySelector("app-stat-card");
  const toolbar = document.querySelector("app-toolbar");
  const viewSlot = document.querySelector("#view-slot");
  const settingsPop = document.querySelector("app-settings-popover");

  const initialMarketApiUrl = String(
    getState().settings?.marketApiBaseUrl || "",
  ).trim();
  const hasWarmCache =
    Boolean(initialMarketApiUrl) &&
    ltpMemoryCache.marketApiUrl === initialMarketApiUrl &&
    ltpMemoryCache.apiLtpMap !== null;

  const ui = {
    quickFilter: "all",
    sortRules: [],
    apiLtpMap: hasWarmCache ? ltpMemoryCache.apiLtpMap : {},
    isRefreshingLtp: false,
    ltpStatus: hasWarmCache ? ltpMemoryCache.ltpStatus : "",
    lastMarketApiUrl: hasWarmCache ? ltpMemoryCache.marketApiUrl : "",
    openRows: [],
    allTrades: [],
  };

  const pageController = new AbortController();
  const { syncNavbar } = wireSharedShell(
    () => ui.allTrades,
    pageController.signal,
  );

  function render() {
    syncNavbar();
    const st = getState();
    const journal = getActiveJournal(st);
    const allComputed = journal.trades.map((t) =>
      computeTradeMetrics(
        t,
        journal.ltpMap || {},
        journal.ltpOverrides,
        undefined,
        ui.apiLtpMap,
      ),
    );
    ui.allTrades = allComputed;
    statCard.kpis = computePositionKPIs(allComputed);

    const openOnly = allComputed.filter((t) => t.openQty > 0 && !t.archived);
    ui.openRows = sortTrades(
      filterTrades(openOnly, { quickFilter: ui.quickFilter }),
      ui.sortRules,
    );

    toolbar.setAttribute("quick-filter", ui.quickFilter);
    toolbar.setAttribute("total-count", String(openOnly.length));
    toolbar.setAttribute("ltp-loading", String(ui.isRefreshingLtp));
    toolbar.setAttribute("ltp-status", ui.ltpStatus);

    viewSlot.innerHTML = "";
    const table = document.createElement("app-trade-table");
    viewSlot.appendChild(table);
    table.data = {
      mode: "pm",
      rows: ui.openRows,
      visibleColumns: getVisibleColumns("positionManager"),
    };
  }

  toolbar.addEventListener("filter-change", (e) => {
    ui.quickFilter = e.detail.quickFilter;
    render();
  });
  toolbar.addEventListener("sort-change", (e) => {
    ui.sortRules = [e.detail];
    render();
  });
  toolbar.addEventListener("refresh-ltp", () =>
    refreshQuotes({ manual: true }),
  );
  document.addEventListener(
    "open-delta-details",
    (event) => settingsPop.openDeltaDetails(event.detail),
    { signal: pageController.signal },
  );
  toolbar.addEventListener("open-settings", () => {
    settingsPop.openColumns({
      gridKey: "positionManager",
      catalog: PM_GRID_COLUMNS,
      visibleColumns: getVisibleColumns("positionManager"),
      defaultColumns: DEFAULT_PM_COLUMNS,
      isCompactTable: getIsCompactTable(),
    });
  });
  document.addEventListener(
    "compact-table-change",
    (event) => setCompactTable(event.detail.isCompactTable),
    { signal: pageController.signal },
  );

  document.addEventListener(
    "inline-edit-sl",
    (e) => updateTrade(e.detail.id, { currentSl: e.detail.currentSl }),
    { signal: pageController.signal },
  );
  document.addEventListener(
    "inline-edit-cmp",
    (e) => setLtpOverride(e.detail.symbol, e.detail.cmp),
    { signal: pageController.signal },
  );

  async function refreshQuotes({ manual = false } = {}) {
    if (ui.isRefreshingLtp) return;
    const marketApiUrl = String(
      getState().settings?.marketApiBaseUrl || "",
    ).trim();
    if (!marketApiUrl) {
      ltpMemoryCache = { marketApiUrl: "", apiLtpMap: null, ltpStatus: "" };
      ui.lastMarketApiUrl = "";
      ui.apiLtpMap = {};
      ui.ltpStatus = "";
      if (manual) {
        showNotification(
          "No Market API URL configured in settings.marketApiBaseUrl.",
          "warning",
        );
      }
      render();
      return;
    }
    if (
      !manual &&
      ltpMemoryCache.marketApiUrl === marketApiUrl &&
      ltpMemoryCache.apiLtpMap !== null
    ) {
      ui.lastMarketApiUrl = marketApiUrl;
      ui.apiLtpMap = ltpMemoryCache.apiLtpMap;
      ui.ltpStatus = ltpMemoryCache.ltpStatus;
      return;
    }
    const openSymbols = ui.allTrades
      .filter((t) => t.openQty > 0 && !t.archived)
      .map((t) => t.symbol);
    if (!openSymbols.length) return;

    ui.lastMarketApiUrl = marketApiUrl;
    ui.isRefreshingLtp = true;
    toolbar.setAttribute("ltp-loading", "true");
    try {
      const { ltpMap, failedSymbols, allFailed } = await fetchLTPs(openSymbols);
      if (pageController.signal.aborted) return;
      const retainedFailedQuotes = Object.fromEntries(
        failedSymbols
          .filter((symbol) => ui.apiLtpMap[symbol])
          .map((symbol) => [symbol, ui.apiLtpMap[symbol]]),
      );
      ui.apiLtpMap = { ...retainedFailedQuotes, ...(ltpMap || {}) };
      ui.ltpStatus = allFailed ? "error" : "success";
      ltpMemoryCache = {
        marketApiUrl,
        apiLtpMap: ui.apiLtpMap,
        ltpStatus: ui.ltpStatus,
      };
      if (allFailed) {
        showNotification(
          "CMP could not be fetched. Showing older prices.",
          "warning",
        );
      }
    } catch (err) {
      if (pageController.signal.aborted) return;
      console.error("Failed to fetch live LTPs:", err);
      ui.ltpStatus = "error";
      showNotification(
        `Failed to fetch live LTPs. Using saved LTP map.`,
        "error",
        0,
      );
    } finally {
      ui.isRefreshingLtp = false;
      if (!pageController.signal.aborted) render();
    }
  }

  const unsubscribe = subscribe(() => {
    render();
    const nextUrl = String(getState().settings?.marketApiBaseUrl || "").trim();
    if (nextUrl && nextUrl !== ui.lastMarketApiUrl) refreshQuotes();
  });
  render();
  refreshQuotes();

  return () => {
    pageController.abort();
    unsubscribe();
  };
}
