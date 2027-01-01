/**
 * Controller for position-manager.html (/position-manager live open risk & unrealised P&L).
 */
import "../components/app-stat-card.js";
import "../components/app-position-table.js";
import { wireSharedShell } from "./shared-shell.js";
import {
  getState,
  getActiveJournal,
  subscribe,
  setCompactTable,
  updateTrade,
  setLtpOverride,
} from "../core/store.js";
import {
  fetchLTPs,
  pruneMarketLtpCache,
} from "../data/market/quote-service.js";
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
import { todayISO } from "../core/formatters.js";
import { getPreviousWorkingDayISO } from "../utils/dates.js";

export function mountPage() {
  const statCard = document.querySelector("app-stat-card");
  const toolbar = document.querySelector("app-toolbar");
  const viewSlot = document.querySelector("#view-slot");
  const settingsPop = document.querySelector("app-settings-popover");

  const ui = {
    quickFilter: "all",
    sortRules: [],
    apiLtpMap: {},
    isRefreshingLtp: false,
    ltpStatus: "",
    ltpUpdatedAt: "",
    lastMarketApiUrl: "",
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
    statCard.kpis = computePositionKPIs(
      allComputed,
      String(new Date().getFullYear()),
    );

    const openOnly = allComputed.filter((t) => t.openQty > 0 && !t.archived);
    ui.openRows = sortTrades(
      filterTrades(openOnly, { quickFilter: ui.quickFilter }),
      ui.sortRules,
    );

    toolbar.setAttribute("quick-filter", ui.quickFilter);
    toolbar.setAttribute("total-count", String(openOnly.length));
    toolbar.setAttribute("ltp-loading", String(ui.isRefreshingLtp));
    toolbar.setAttribute("ltp-status", ui.ltpStatus);
    toolbar.setAttribute("ltp-updated-at", ui.ltpUpdatedAt);

    viewSlot.innerHTML = "";
    const table = document.createElement("app-position-table");
    viewSlot.appendChild(table);
    table.data = {
      rows: ui.openRows,
      visibleColumns: getVisibleColumns("positionManager"),
      sortRule: ui.sortRules[0] || { column: "date", dir: "asc" },
    };
  }

  toolbar.addEventListener("filter-change", (e) => {
    ui.quickFilter = e.detail.quickFilter;
    render();
  });
  document.addEventListener(
    "sort-change",
    (e) => {
      ui.sortRules = [e.detail];
      render();
    },
    { signal: pageController.signal },
  );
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
    const today = todayISO();
    const previousWorkingDay = getPreviousWorkingDayISO(today);
    const relevantTrades = ui.allTrades.filter(
      (t) =>
        !t.archived &&
        (t.openQty > 0 ||
          (t.isClosed &&
            t.latestExitDate >= previousWorkingDay &&
            t.latestExitDate <= today)),
    );
    const marketApiUrl = String(
      getState().settings?.marketApiBaseUrl || "",
    ).trim();
    if (!marketApiUrl) {
      pruneMarketLtpCache(relevantTrades);
      ui.lastMarketApiUrl = "";
      ui.apiLtpMap = {};
      ui.ltpStatus = "";
      ui.ltpUpdatedAt = "";
      if (manual) {
        showNotification(
          "No Market API URL configured in settings.marketApiBaseUrl.",
          "warning",
        );
      }
      render();
      return;
    }
    if (!relevantTrades.length) {
      pruneMarketLtpCache(relevantTrades);
      ui.apiLtpMap = {};
      ui.ltpStatus = "";
      ui.ltpUpdatedAt = "";
      render();
      return;
    }

    ui.lastMarketApiUrl = marketApiUrl;
    ui.isRefreshingLtp = true;
    toolbar.setAttribute("ltp-loading", "true");
    try {
      const { ltpMap, failedSymbols, allFailed, updatedAt } = await fetchLTPs(
        relevantTrades,
        { forceRefresh: manual },
      );
      if (pageController.signal.aborted) return;
      ui.apiLtpMap = ltpMap || {};
      ui.ltpStatus = allFailed || failedSymbols.length ? "error" : "success";
      if (updatedAt) ui.ltpUpdatedAt = updatedAt;
      if (allFailed || failedSymbols.length) {
        showNotification(
          allFailed
            ? "CMP could not be fetched. Showing older prices."
            : `CMP unavailable for ${failedSymbols.join(", ")}. Showing saved prices.`,
          "warning",
          0,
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
