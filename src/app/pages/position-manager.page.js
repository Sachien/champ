/**
 * Controller for position-manager.html (/position-manager live open risk & unrealised P&L).
 */
import "../components/app-stat-card.js";
import "../components/app-trade-table.js";
import "../components/app-trade-charts-grid.js";
import { wireSharedShell } from "./shared-shell.js";
import {
  getState,
  getActiveJournal,
  subscribe,
  updateTrade,
  setLtpOverride,
} from "../core/store.js";
import { fetchLTPs } from "../core/market-api.js";
import {
  computeTradeMetrics,
  computePositionKPIs,
  filterTrades,
  sortTrades,
} from "../core/journal-engine.js";
import { DEFAULT_PM_COLUMNS } from "../core/journal-storage.js";
import { PM_GRID_COLUMNS } from "../core/columns-config.js";

export function mountPage() {
  const statCard = document.querySelector("app-stat-card");
  const toolbar = document.querySelector("app-toolbar");
  const viewSlot = document.querySelector("#view-slot");
  const settingsPop = document.querySelector("app-settings-popover");

  const ui = {
    tab: "Table",
    quickFilter: "all",
    sortRules: [],
    peek: false,
    ltpMap: {},
    openRows: [],
  };

  const pageController = new AbortController();
  const { syncNavbar } = wireSharedShell(
    () => ui.openRows,
    pageController.signal,
  );

  function render() {
    syncNavbar();
    const st = getState();
    const journal = getActiveJournal(st);
    const ltpMap = { ...ui.ltpMap, ...(journal.ltpMap || {}) };
    const allComputed = journal.trades.map((t) =>
      computeTradeMetrics(t, ltpMap, journal.ltpOverrides),
    );
    statCard.kpis = computePositionKPIs(allComputed);

    const openOnly = allComputed.filter((t) => t.openQty > 0 && !t.archived);
    ui.openRows = sortTrades(
      filterTrades(openOnly, { quickFilter: ui.quickFilter }),
      ui.sortRules,
    );

    toolbar.setAttribute("tab", ui.tab);
    toolbar.setAttribute("quick-filter", ui.quickFilter);
    toolbar.setAttribute("total-count", String(openOnly.length));
    toolbar.setAttribute("peek", String(ui.peek));

    viewSlot.innerHTML = "";
    if (ui.tab === "Charts") {
      const grid = document.createElement("app-trade-charts-grid");
      viewSlot.appendChild(grid);
      grid.data = { rows: ui.openRows, peek: ui.peek, pageSize: 12 };
    } else {
      const table = document.createElement("app-trade-table");
      viewSlot.appendChild(table);
      table.data = {
        mode: "pm",
        rows: ui.openRows,
        visibleColumns:
          st.settings?.visibleColumns?.positionManager || DEFAULT_PM_COLUMNS,
      };
    }
  }

  toolbar.addEventListener("tab-change", (e) => {
    ui.tab = e.detail.tab;
    render();
  });
  toolbar.addEventListener("filter-change", (e) => {
    ui.quickFilter = e.detail.quickFilter;
    render();
  });
  toolbar.addEventListener("sort-change", (e) => {
    ui.sortRules = [e.detail];
    render();
  });
  toolbar.addEventListener("peek-change", (e) => {
    ui.peek = e.detail.peek;
    render();
  });
  toolbar.addEventListener("open-settings", () => {
    const st = getState();
    settingsPop.openColumns({
      gridKey: "positionManager",
      catalog: PM_GRID_COLUMNS,
      visibleColumns:
        st.settings?.visibleColumns?.positionManager || DEFAULT_PM_COLUMNS,
      defaultColumns: DEFAULT_PM_COLUMNS,
    });
  });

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

  async function refreshQuotes() {
    const symbols = getActiveJournal().trades.map((t) => t.symbol);
    const { ltps } = await fetchLTPs(symbols);
    if (pageController.signal.aborted) return;
    ui.ltpMap = Object.fromEntries(ltps.map((q) => [q.symbol, q]));
    render();
  }

  const unsubscribe = subscribe(() => render());
  refreshQuotes();

  return () => {
    pageController.abort();
    unsubscribe();
  };
}
